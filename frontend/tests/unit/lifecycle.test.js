import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { bona, dara, sari } from './setup.js';
import {
  commitCaseEvent,
  getProposal,
  listProposals,
} from '../../src/features/proposals/mock.js';
import {
  GROUPS,
  MOVES,
  STAGES,
  WRITING,
  deriveCase,
  groupOf,
  newsFor,
  queueRows,
  statusOf,
  statusesIn,
  trackerOf,
  viewFor,
  waitingOn,
  workload,
} from '../../src/features/proposals/model.js';
import { nextStepOf } from '../../src/features/proposals/nextStep.js';
import { isWriting, stageSeqOf } from '../../src/features/offers/model.js';

beforeEach(() => localStorage.clear());

let commands = 0;
const commit = (session, proposalId, type, data = {}) =>
  commitCaseEvent(session, {
    proposalId,
    type,
    data,
    commandId: `command-${(commands += 1)}`,
  });
const event = (type, by, n) => ({
  id: `x-${n}`,
  seq: n + 1,
  type,
  by,
  at: `2026-12-0${n + 1}T02:00:00.000Z`,
  actor: { id: `acc-${by}`, name: by },
  ...(type === 'approval' && { terms: { total: 1 }, reasons: ['SECRET'] }),
  ...(type === 'offer' && {
    offer: { id: 'o', version: 1, total: 1, parts: {}, duties: [], note: '' },
  }),
  ...(by === 'admin' && { reason: 'SECRET' }),
});
const record = (steps, more = {}) => ({
  id: 'x',
  ownerId: 'acc-sari',
  name: 'X',
  date: '',
  documents: [{ id: 'd', version: 1 }],
  events: steps.map((step, i) => event(...step.split(':'), i)),
  ...more,
});

const NEW = ['sent:organizer'];
const SELECTED = [...NEW, 'selected:reviewer'];
const SUBMITTED = [...SELECTED, 'approval:reviewer'];
const APPROVED = [...SUBMITTED, 'approved:admin'];
const PUBLISHED = [...APPROVED, 'offer:reviewer'];
const COUNTER = [...PUBLISHED, 'changes:organizer'];

/* Section 4 of the functional specification: [case, organizer, reviewer, admin, who has to act, tracker stage].
   The outcome of a closed case follows after "Closed" */
const MATRIX = {
  processing: [
    record(NEW, { evaluation: 'processing' }),
    'Processing proposal',
    'AI evaluation running',
    'Processing',
    'system',
    2,
  ],
  failed: [
    record(NEW, { evaluation: 'failed' }),
    'Processing issue',
    'Evaluation failed',
    'Processing exception',
    'reviewer',
    2,
  ],
  new: [
    record(NEW),
    'Awaiting sponsor review',
    'Review required',
    'Under review',
    'reviewer',
    2,
  ],
  asked: [
    record([...NEW, 'asked:reviewer']),
    'Action required: provide clarification',
    'Awaiting organizer response',
    'Awaiting organizer',
    'organizer',
    2,
  ],
  replied: [
    record([...NEW, 'asked:reviewer', 'replied:organizer']),
    'Awaiting sponsor review',
    'Review required',
    'Under review',
    'reviewer',
    2,
  ],
  selected: [
    record(SELECTED),
    'Offer preparation',
    'Action required: draft offer',
    'Offer being prepared',
    'reviewer',
    3,
  ],
  approval: [
    record(SUBMITTED),
    'Offer preparation',
    'Awaiting Admin approval',
    'Action required: approve offer',
    'admin',
    3,
  ],
  returned: [
    record([...SUBMITTED, 'returned:admin']),
    'Offer preparation',
    'Action required: revise offer',
    'Returned for revision',
    'reviewer',
    3,
  ],
  approved: [
    record(APPROVED),
    'Offer preparation',
    'Action required: publish offer',
    'Approved, awaiting publication',
    'reviewer',
    3,
  ],
  offer: [
    record(PUBLISHED),
    'Action required: respond to offer',
    'Awaiting organizer decision',
    'Awaiting organizer decision',
    'organizer',
    4,
  ],
  changes: [
    record(COUNTER),
    'Awaiting revised offer',
    'Action required: review requested changes',
    'Negotiation in progress',
    'reviewer',
    4,
  ],
  accepted: [
    record([...PUBLISHED, 'accepted:organizer']),
    'Offer accepted',
    'Offer accepted',
    'Commitment accepted',
    null,
    4,
  ],
  rejected: [
    record([...NEW, 'declined:reviewer']),
    'Closed: not selected',
    'Closed: proposal rejected',
    'Closed: proposal rejected',
    null,
    2,
  ],
  refused: [
    record([...SUBMITTED, 'refused:admin']),
    'Closed: not selected',
    'Closed: commitment rejected',
    'Closed: commitment rejected',
    null,
    3,
  ],
  declined: [
    record([...PUBLISHED, 'declined:organizer']),
    'Closed: offer declined',
    'Closed: offer declined',
    'Closed: offer declined',
    null,
    4,
  ],
  withdrawn: [
    record([...SELECTED, 'withdrawn:organizer']),
    'Closed: withdrawn',
    'Closed: withdrawn',
    'Closed: withdrawn',
    null,
    3,
  ],
  expired: [
    record([...PUBLISHED, 'expired:system']),
    'Closed: offer expired',
    'Closed: offer expired',
    'Closed: offer expired',
    null,
    4,
  ],
};

test('every state has the words and the responsible role of the visibility matrix, for all three roles', () => {
  assert.deepEqual(Object.keys(MATRIX).sort(), Object.keys(STAGES).sort());
  for (const [
    stage,
    [item, forOrganizer, forReviewer, forAdmin, on, at],
  ] of Object.entries(MATRIX)) {
    assert.equal(deriveCase(item).stage, stage);
    assert.equal(STAGES[stage].on, on, stage);
    for (const [role, session, words] of [
      ['organizer', sari, forOrganizer],
      ['reviewer', dara, forReviewer],
      ['admin', bona, forAdmin],
    ]) {
      const seen = viewFor(session, item);
      assert.equal(statusOf(seen, role)[0], words, `${stage}, ${role}`);
      const steps = trackerOf(seen, role);
      assert.equal(steps.length, 5);
      const reached = steps.findLastIndex(({ state }) => state) + 1;
      assert.equal(reached, at, `${stage}, ${role}`);
      assert.deepEqual(steps[4], {
        label: 'Partnership',
        state: '',
        note: 'Later',
      });
      const turn = steps.some(({ state }) => state === 'mine');
      assert.equal(turn, on === role, `${stage}, ${role}`);
      assert.equal(waitingOn(seen, role) === '', !on, stage);
    }
    /* An overview of the organizer never crashes on a state that they can see */
    const own = viewFor(sari, item);
    assert.ok(nextStepOf({ ...own, tasks: [] }).title, stage);
  }
});

test('older cases without the new entries keep their state', () => {
  const stageOf = (...steps) => deriveCase(record([...NEW, ...steps])).stage;
  assert.equal(stageOf('offer:reviewer'), 'offer');
  assert.equal(stageOf('approval:reviewer', 'note:reviewer'), 'approval');
  assert.equal(stageOf('approval:reviewer', 'offer:reviewer'), 'offer');
  assert.equal(stageOf('offer:reviewer', 'changes:organizer'), 'changes');
  assert.equal(stageOf('declined:reviewer', 'assign:reviewer'), 'rejected');
  assert.equal(
    stageOf('offer:reviewer', 'changes:organizer', 'retained:reviewer'),
    'offer',
  );
});

test('a private entry changes nothing for the organizer, and what is private never reaches them', () => {
  for (const [before, type, by] of [
    [NEW, 'approval', 'reviewer'],
    [SELECTED, 'approval', 'reviewer'],
    [SUBMITTED, 'approved', 'admin'],
    [SUBMITTED, 'returned', 'admin'],
    [COUNTER, 'approval', 'reviewer'],
    [COUNTER, 'note', 'reviewer'],
  ]) {
    const after = viewFor(sari, record([...before, `${type}:${by}`]));
    assert.deepEqual(after, viewFor(sari, record(before)), type);
    assert.doesNotMatch(JSON.stringify(after), /SECRET|admin/);
  }
  /* After a request for changes they keep reading that a revised offer is on its way */
  const again = viewFor(sari, record([...COUNTER, 'approval:reviewer']));
  assert.equal(statusOf(again, 'organizer')[0], 'Awaiting revised offer');
  /* A refusal is visible, but not who refused or why */
  const refused = viewFor(sari, record([...SUBMITTED, 'refused:admin']));
  assert.equal(refused.stage, 'refused');
  assert.doesNotMatch(JSON.stringify(refused), /SECRET|admin/);
});

test('an admin approves and a reviewer writes, never the other way round', () => {
  const forbidden = { code: 'forbidden' };
  for (const type of [
    'asked',
    'selected',
    'approval',
    'offer',
    'declined',
    'note',
    'assign',
    'message',
  ])
    assert.throws(
      () => commit(bona, 'khmer-dance-night', type),
      forbidden,
      type,
    );
  for (const type of ['approved', 'refused'])
    assert.throws(
      () => commit(dara, 'khmer-dance-night', type),
      forbidden,
      type,
    );
  assert.equal(commit(bona, 'khmer-dance-night', 'approved').stage, 'approved');
  const event = getProposal(dara, 'khmer-dance-night').events.at(-1);
  assert.deepEqual([event.by, event.actor.name], ['admin', 'Bona S.']);
  /* Decided once */
  assert.throws(() => commit(bona, 'khmer-dance-night', 'refused'), {
    code: 'conflict',
  });
});

test('there is a sample case for every state, and every role finds it in one group', () => {
  const all = listProposals(dara);
  assert.deepEqual(
    [...new Set(all.map(({ stage }) => stage))].sort(),
    Object.keys(STAGES).sort(),
  );
  const own = listProposals(sari).map(({ id }) => id);
  for (const [session, role] of [
    [sari, 'organizer'],
    [dara, 'reviewer'],
    [bona, 'admin'],
  ]) {
    const list = listProposals(session);
    const view = { stages: [], sort: 'date' };
    const sizes = Object.keys(GROUPS).map(
      (group) => queueRows(list, { ...view, group }, session).shown.length,
    );
    assert.ok(
      sizes.every((size) => size > 0),
      `${role}: ${sizes}`,
    );
    assert.equal(
      sizes.reduce((a, b) => a + b),
      list.length,
    );
    assert.equal(sizes[0], workload(list, role));
    const counted = statusesIn(list, role).flatMap(([stages]) =>
      stages.split(','),
    );
    assert.equal(new Set(counted).size, counted.length);
  }
  assert.equal(
    groupOf(getProposal(sari, 'khmer-dance-night'), 'organizer'),
    'waiting',
  );
  assert.ok(own.includes('khmer-dance-night'));
});

test('the admin hears of requests, the reviewer of the decision', () => {
  const titles = (session, role) =>
    newsFor(listProposals(session), role).map(({ title }) => title);
  assert.ok(
    titles(bona, 'admin').every((title) => title === 'Offer to approve'),
  );
  assert.ok(titles(bona, 'admin').length);
  commit(bona, 'khmer-dance-night', 'approved');
  assert.equal(titles(dara, 'reviewer')[0], 'Offer approved');
  assert.ok(!titles(sari, 'organizer').includes('Offer approved'));
});

/* A feature does not import another one, so the offers repeat two lists */
test('the lists in the offers feature match the lists of the case', () => {
  for (const type of Object.keys(MOVES))
    assert.equal(stageSeqOf({ events: [{ type, seq: 7 }] }), 7, type);
  assert.equal(stageSeqOf({ events: [{ type: 'note', seq: 7 }] }), undefined);
  assert.deepEqual(
    Object.keys(STAGES)
      .filter((stage) => isWriting({ stage }))
      .sort(),
    [...WRITING].sort(),
  );
});
