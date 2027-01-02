import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dara, sari } from './setup.js';
import {
  bandOf,
  declineReasons,
  evidenceFor,
  scoreText,
} from '../../src/features/analysis/model.js';
import { getAnalysis } from '../../src/features/analysis/mock.js';
import {
  cashLimitFor,
  olderOffer,
  policyLimit,
  prepareOffer,
} from '../../src/features/offers/model.js';
import { getDraft, saveDraft } from '../../src/features/offers/mock.js';
import {
  MAX_BYTES,
  checkPdf,
  passages,
} from '../../src/features/documents/model.js';
import { findViolations } from '../../scripts/check-boundaries.mjs';

test('the bands start at 0, 40, 60 and 80', () => {
  assert.deepEqual(
    [0, 39, 40, 59, 60, 79, 80, 100].map((score) => bandOf(score)),
    ['Low', 'Low', 'Fair', 'Fair', 'Good', 'Good', 'Excellent', 'Excellent'],
  );
  assert.equal(bandOf(15, 30), 'Fair');
  assert.deepEqual(
    [
      scoreText({ status: 'scored', score: 0 }),
      scoreText({ status: 'missing', score: null }),
      scoreText({ status: 'pending', score: null }),
    ],
    ['0 Low', 'No score', 'Not analyzed'],
  );
});

test('a company has its own cash tiers', () => {
  const cash = { tiers: [{ minScore: 50, maxScore: 100, limit: 800 }] };
  assert.deepEqual(
    [null, 49, 50].map((score) => policyLimit(score, cash)),
    [0, 0, 800],
  );
});

test('the cash limit follows its own tiers, and no score means no cash', () => {
  assert.deepEqual(
    [null, 0, 54, 55, 74, 75, 100].map(cashLimitFor),
    [0, 0, 0, 3000, 3000, 5000, 5000],
  );
  const cash = (value) => ({
    parts: { cash: { value, terms: '' } },
    duties: [],
    note: '',
  });
  const typeFor = (value, score, budgetNeedsApproval = false) =>
    prepareOffer(cash(value), { score, budgetNeedsApproval }).type;
  assert.deepEqual(
    [
      typeFor(3000, 65),
      typeFor(3001, 65),
      typeFor(1, null),
      typeFor(100, 90, true),
    ],
    ['offer', 'approval', 'approval', 'approval'],
  );
});

test('only an offer that was replaced counts as older', () => {
  const proposal = { offers: [{ version: 1 }, { version: 2 }] };
  assert.deepEqual(
    [0, 1, 2, 3].map((version) => olderOffer(proposal, version)?.version),
    [undefined, 1, undefined, undefined],
  );
});

test('an own offer and the offer that follows the suggestion are two drafts, and sending removes both', () => {
  saveDraft(dara, 'p', { note: 'suggested' }, false);
  saveDraft(dara, 'p', { note: 'own' }, true);
  assert.deepEqual(
    [getDraft(dara, 'p', false).note, getDraft(dara, 'p', true).note],
    ['suggested', 'own'],
  );
  saveDraft(dara, 'p', null, true);
  assert.deepEqual(
    [getDraft(dara, 'p', false), getDraft(dara, 'p', true)],
    [null, null],
  );
});

test('organizers cannot read analyses and offer drafts', () => {
  assert.throws(() => getAnalysis(sari, 'tech-startup-summit:1'), {
    code: 'forbidden',
  });
  assert.throws(() => getDraft(sari, 'tech-startup-summit'), {
    code: 'forbidden',
  });
  const analysis = getAnalysis(dara, 'tech-startup-summit:1');
  assert.equal(
    analysis.criteria.reduce((all, { points }) => all + points, 0),
    65,
  );
  assert.ok(
    analysis.criteria.every(({ evidence }) =>
      evidence.every(
        (key) =>
          evidenceFor(analysis, key, { answers: [], newestVersion: 1 })?.page,
      ),
    ),
  );
  assert.ok(Array.isArray(declineReasons(analysis)));
});

test('a PDF needs the right name, size and content', async () => {
  const file = (name, parts) => new File(parts, name);
  await checkPdf(file('ok.PDF', ['%PDF-1.7']));
  await assert.rejects(checkPdf(file('a.txt', ['%PDF-1.7'])), { code: 'type' });
  await assert.rejects(checkPdf(file('a.pdf', ['<html>'])), { code: 'type' });
  await assert.rejects(
    checkPdf(file('a.pdf', ['%PDF-', new Uint8Array(MAX_BYTES)])),
    { code: 'size' },
  );
  assert.deepEqual(passages('For {who|2,000 students} now'), [
    ['For ', null],
    ['2,000 students', 'who'],
    [' now', null],
  ]);
});

test('the boundary check finds sibling, deep and upward imports, relative and through the alias', () => {
  const broken = (file, source) => findViolations({ [file]: source }).length;
  assert.equal(
    broken('features/offers/a.js', "import { x } from '../analysis/model.js'"),
    1,
  );
  assert.equal(
    broken(
      'features/offers/components/a.jsx',
      "import '@/features/analysis/index.js'",
    ),
    1,
  );
  assert.equal(
    broken(
      'features/offers/a.js',
      "const x = import('@/features/analysis/model.js')",
    ),
    1,
  );
  assert.equal(
    broken('features/offers/a.js', "export * from '../../app/session.js'"),
    1,
  );
  assert.equal(
    broken('features/offers/a.css', "@import '../analysis/analysis.css'"),
    1,
  );
  assert.equal(
    broken('app/a.js', "import { x } from '@/features/offers/model.js'"),
    1,
  );
  assert.equal(
    broken(
      'app/a.js',
      "import { x } from '../features/offers/components/B.jsx'",
    ),
    1,
  );
  assert.equal(
    broken(
      'shared/lib/a.js',
      "import {\n  x,\n} from '../../features/offers/index.js'",
    ),
    1,
  );
  assert.equal(
    broken(
      'app/a.js',
      "import { x } from '@/features/offers/index.js'\nimport y from '../features/offers'\nimport z from 'react'",
    ),
    0,
  );
  assert.equal(
    broken(
      'features/offers/a.js',
      "import { x } from './model.js'\nimport y from '@/shared/lib/index.js'\n// import '../analysis/x.js'",
    ),
    0,
  );
});
