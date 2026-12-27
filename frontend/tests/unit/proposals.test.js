import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { dara, sari, sophea } from './setup.js';
import {
  commitCaseEvent,
  getProposal,
  listProposals,
  submitProposal,
} from '../../src/features/proposals/mock.js';
import {
  getAnswerDraft,
  saveAnswerDraft,
} from '../../src/features/discussion/mock.js';
import {
  newsFor,
  queueRows,
  queueSearch,
  readQueue,
} from '../../src/features/proposals/model.js';
import { prepareOffer } from '../../src/features/offers/model.js';

const RIVERSIDE = 'riverside-music-weekend';
const YOUTH = 'national-youth-festival';
const STARTUP = 'tech-startup-summit';
const TERMS = {
  parts: { ride: { value: 700, terms: '100 rides' } },
  duties: ['logo'],
  note: '',
  total: 700,
};
let commands = 0;
const commit = (
  session,
  proposalId,
  type,
  data = {},
  commandId = `command-${(commands += 1)}`,
) => commitCaseEvent(session, { proposalId, type, data, commandId });
const conflict = { code: 'conflict' };

beforeEach(() => localStorage.clear());

test('an organizer sees only their own cases, a reviewer sees all', () => {
  assert.equal(listProposals(dara).length, 46);
  const own = listProposals(sari);
  assert.equal(own.length, 6);
  assert.ok(own.every((proposal) => proposal.ownerId === 'acc-sari'));
  assert.equal(getProposal(sophea, RIVERSIDE), null);
  assert.throws(() => commit(sophea, RIVERSIDE, 'message', { text: 'Hi' }), {
    code: 'not-found',
  });
});

test('notes, unsent offers, the reviewer and the analysis never reach the organizer', () => {
  commit(dara, STARTUP, 'note', { text: 'SECRET-NOTE' });
  commit(dara, STARTUP, 'assign');
  commit(dara, STARTUP, 'approval', {
    terms: { ...TERMS, note: 'SECRET-OFFER' },
    reasons: ['SECRET-REASON'],
  });
  const seen = getProposal(sari, STARTUP);
  assert.doesNotMatch(JSON.stringify(seen), /SECRET/);
  assert.ok(
    seen.events.every(
      ({ type }) => !['note', 'approval', 'analysis', 'assign'].includes(type),
    ),
  );
  for (const key of [
    'analysis',
    'pendingApproval',
    'reviewer',
    'budgetNeedsApproval',
  ])
    assert.equal(key in seen, false, key);
  assert.equal(seen.offer, null);
  assert.equal(
    getProposal(dara, STARTUP).pendingApproval.terms.note,
    'SECRET-OFFER',
  );
});

test('the same command counts once', () => {
  const before = getProposal(dara, STARTUP).events.length;
  commit(dara, STARTUP, 'offer', { terms: TERMS }, 'twice');
  const after = commit(dara, STARTUP, 'offer', { terms: TERMS }, 'twice');
  assert.equal(after.events.length, before + 1);
  assert.equal(after.offers.length, 1);
});

test('the same submission creates one case, and the next one gets its own address and reference', () => {
  const submission = (submissionId) => ({
    submissionId,
    contact: { name: 'Sari', org: 'SEA', email: 's@example.com', phone: '1' },
    document: { id: `doc-${submissionId}`, name: 'My_Event.pdf', size: 10 },
  });
  const first = submitProposal(sari, submission('a'));
  assert.equal(submitProposal(sari, submission('a')).id, first.id);
  const second = submitProposal(sari, submission('b'));
  assert.deepEqual(
    [first.id, first.ref, second.id, second.ref],
    ['my-event', 'GP-1071', 'my-event-2', 'GP-1072'],
  );
  assert.equal(first.name, 'My Event');
  const seen = getProposal(dara, first.id);
  assert.deepEqual(
    [seen.date, seen.stage, seen.analysis.status, seen.analysis.score],
    ['', 'new', 'pending', null],
  );
  assert.throws(() => submitProposal(dara, submission('c')), {
    code: 'forbidden',
  });
});

test('each stage takes only the actions that belong to it', () => {
  assert.throws(
    () => commit(sari, RIVERSIDE, 'accepted', { offerId: 'x' }),
    conflict,
  );
  assert.throws(
    () => commit(sari, RIVERSIDE, 'offer', { terms: TERMS }),
    conflict,
  );
  assert.throws(() => commit(dara, YOUTH, 'accepted', {}), conflict);
  assert.throws(
    () => commit(dara, YOUTH, 'declined', { text: 'No', reasons: [] }),
    conflict,
  );
  const { offer } = getProposal(sari, YOUTH);
  commit(sari, YOUTH, 'accepted', { offerId: offer.id });
  assert.throws(
    () => commit(sari, YOUTH, 'declined', { offerId: offer.id, text: '' }),
    conflict,
  );
});

test('questions, answers and a new PDF: the old score is stale until the analysis runs again', () => {
  const document = { id: 'doc-v', name: 'v2.pdf', size: 5 };
  const count = getProposal(sari, RIVERSIDE).questions.length;
  commit(sari, RIVERSIDE, 'replied', {
    answers: Array.from({ length: count }, (_, i) => `Answer ${i}`),
    document,
  });
  let seen = getProposal(dara, RIVERSIDE);
  assert.deepEqual(
    [seen.stage, seen.analysis.stale, seen.currentDocument.version],
    ['replied', true, 2],
  );
  commit(dara, RIVERSIDE, 'analysis', {
    analysisId: `${RIVERSIDE}:2`,
    score: 78,
    documentVersion: 2,
  });
  seen = getProposal(dara, RIVERSIDE);
  assert.deepEqual(
    [seen.stage, seen.analysis.stale, seen.analysis.score],
    ['replied', false, 78],
  );
});

test('a score of zero is a score, no score and not analyzed are not', () => {
  const statusOf = (score) =>
    commit(dara, STARTUP, 'analysis', {
      analysisId: 'x',
      score,
      documentVersion: 1,
    }).analysis;
  assert.deepEqual([statusOf(0).status, statusOf(0).score], ['scored', 0]);
  assert.deepEqual(
    [statusOf(null).status, statusOf(null).score],
    ['missing', null],
  );
  statusOf(0);
  const rows = queueRows(
    listProposals(dara),
    { stages: [], mine: false, sort: 'score' },
    'acc-dara',
  ).shown;
  const zero = rows.findIndex(({ analysis }) => analysis.score === 0);
  assert.ok(
    zero > 0 &&
      rows.slice(zero + 1).every(({ analysis }) => analysis.score == null),
  );
});

test('an offer above the limit reaches the organizer only after the approval, with the same terms', () => {
  const draft = {
    parts: { cash: { value: 9000, terms: 'Paid after the event' } },
    duties: ['logo'],
    note: '',
  };
  const { type, data } = prepareOffer(draft, {
    score: 65,
    budgetNeedsApproval: false,
  });
  assert.equal(type, 'approval');
  const { pendingApproval } = commit(dara, STARTUP, type, data);
  assert.equal(getProposal(sari, STARTUP).offer, null);
  assert.throws(
    () => commit(dara, STARTUP, 'offer', { terms: TERMS }),
    conflict,
  );
  assert.throws(
    () => commit(dara, STARTUP, 'offer', { approvalId: 'other' }),
    conflict,
  );
  commit(dara, STARTUP, 'offer', { approvalId: pendingApproval.id });
  const seen = getProposal(sari, STARTUP);
  assert.deepEqual([seen.stage, seen.offer.total], ['offer', 9000]);
  assert.equal(getProposal(dara, STARTUP).pendingApproval, null);
});

test('a new offer keeps the old one, and an answer to the old one is refused', () => {
  const first = getProposal(sari, YOUTH).offer;
  commit(sari, YOUTH, 'changes', { offerId: first.id, text: 'More rides' });
  commit(dara, YOUTH, 'offer', { terms: TERMS });
  const seen = getProposal(sari, YOUTH);
  assert.deepEqual(
    [seen.offers.length, seen.offers[0].total, seen.offer.total],
    [2, first.total, 700],
  );
  assert.throws(
    () => commit(sari, YOUTH, 'accepted', { offerId: first.id }),
    conflict,
  );
});

test('news shows the actions of the other side, newest first', () => {
  commit(dara, STARTUP, 'message', { text: 'Hello' });
  assert.equal(
    newsFor(listProposals(sari), 'organizer')[0].title,
    'New message from Grab',
  );
  assert.ok(
    newsFor(listProposals(dara), 'reviewer').every(
      ({ title }) => title !== 'New message from Grab',
    ),
  );
});

test('the filters of the queue survive a round trip through the address', () => {
  const query = { stages: ['replied', 'asked'], mine: true, sort: 'score' };
  assert.deepEqual(readQueue(new URLSearchParams(queueSearch(query))), query);
  assert.deepEqual(readQueue(new URLSearchParams('stage=nonsense&sort=x')), {
    stages: [],
    mine: false,
    sort: 'waiting',
  });
});

test('evidence that arrives during a run makes the result stale', () => {
  const { evidenceSeq } = getProposal(dara, STARTUP).analysis;
  commit(sari, STARTUP, 'message', {
    text: 'New PDF',
    document: { id: 'doc-2', name: 'v2.pdf', size: 5 },
  });
  const seen = commit(dara, STARTUP, 'analysis', {
    analysisId: 'x',
    score: 70,
    documentVersion: 1,
    basedOn: evidenceSeq,
  });
  assert.equal(seen.analysis.stale, true);
  assert.equal(
    commit(dara, STARTUP, 'analysis', {
      analysisId: 'x',
      score: 70,
      documentVersion: 2,
      basedOn: seen.analysis.evidenceSeq,
    }).analysis.stale,
    false,
  );
});

test('answers stay with the questions they were written for', () => {
  const { questions, askedId } = getProposal(sari, RIVERSIDE);
  assert.equal(getAnswerDraft(sari, RIVERSIDE).askedId, askedId);
  const answers = questions.map((_, i) => `Answer ${i}`);
  commit(sari, RIVERSIDE, 'replied', { answers });
  commit(dara, RIVERSIDE, 'asked', {
    questions: ['Who pays for security?'],
    wantsFile: false,
  });
  const seen = getProposal(dara, RIVERSIDE);
  assert.deepEqual(
    [seen.questions, seen.answered],
    [['Who pays for security?'], { questions, answers }],
  );
  assert.notEqual(seen.askedId, askedId);
  /* Saving for the new questions does not carry the old answers along */
  assert.deepEqual(
    saveAnswerDraft(sari, RIVERSIDE, { askedId: seen.askedId, document: null })
      .answers,
    [],
  );
});
