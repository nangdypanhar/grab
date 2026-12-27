import { addDays, daysBetween, many, today } from '../../shared/lib/format.js';
import { paths } from '../../shared/lib/paths.js';

/* ---------- Stages ---------- */
/* Each role has its own words for a stage: [text, kind of tag, icon] */
export const STAGES = {
  new: {
    reviewer: ['To review', 'turn', 'inbox'],
    organizer: ['In review', 'info', 'eye'],
  },
  replied: {
    reviewer: ['Reply received', 'turn', 'reply'],
    organizer: ['In review', 'info', 'eye'],
  },
  changes: {
    reviewer: ['Changes requested', 'turn', 'pencil-line'],
    organizer: ['Changes requested', 'info', 'pencil-line'],
  },
  asked: {
    reviewer: ['Waiting for organizer', '', 'hourglass'],
    organizer: ['Needs your reply', 'turn', 'message-circle-question-mark'],
  },
  offer: {
    reviewer: ['Offer sent', 'offer', 'ticket'],
    organizer: ['Offer received', 'turn', 'ticket'],
  },
  accepted: {
    reviewer: ['Accepted', 'ok', 'circle-check'],
    organizer: ['Accepted', 'ok', 'circle-check'],
  },
  declined: {
    reviewer: ['Declined', '', 'circle-minus'],
    organizer: ['Declined', '', 'circle-minus'],
  },
};
/* The entries that move a proposal to another stage. All others leave it where it is */
const MOVES = {
  sent: 'new',
  asked: 'asked',
  replied: 'replied',
  offer: 'offer',
  changes: 'changes',
  accepted: 'accepted',
  declined: 'declined',
};
const OPEN = ['new', 'replied', 'changes', 'asked'];
export const isClosed = ({ stage }) =>
  stage === 'accepted' || stage === 'declined';
export const isYourTurn = ({ stage }, role) =>
  (role === 'reviewer'
    ? ['new', 'replied', 'changes']
    : ['offer', 'asked']
  ).includes(stage);
export const canAsk = (proposal) =>
  OPEN.includes(proposal.stage) && !proposal.pendingApproval;

/* Who may add an entry, and at which stages */
const ALLOWED = {
  asked: { reviewer: OPEN },
  analysis: { reviewer: [...OPEN, 'offer'] },
  approval: { reviewer: [...OPEN, 'offer'] },
  offer: { reviewer: [...OPEN, 'offer'] },
  assign: { reviewer: [...OPEN, 'offer', 'accepted', 'declined'] },
  note: { reviewer: [...OPEN, 'offer', 'accepted', 'declined'] },
  replied: { organizer: ['asked'] },
  changes: { organizer: ['offer'] },
  accepted: { organizer: ['offer'] },
  declined: { reviewer: OPEN, organizer: ['offer'] },
  message: {
    reviewer: [...OPEN, 'offer', 'accepted'],
    organizer: [...OPEN, 'offer', 'accepted'],
  },
  task: { reviewer: ['accepted'], organizer: ['accepted'] },
};
export const mayCommit = (role, type, stage) =>
  !!ALLOWED[type]?.[role]?.includes(stage);

/* ---------- One case, and everything that follows from its entries ---------- */
const PRIVATE = ['note', 'approval', 'analysis', 'assign'];
const PRIVATE_FIELDS = [
  'analysis',
  'pendingApproval',
  'reviewer',
  'budgetNeedsApproval',
];

function tasksOf(record, acceptedAt, offer) {
  const before = (n) => record.date && addDays(record.date, n);
  const list = record.tasks ?? [
    {
      who: 'reviewer',
      text: 'Send the partnership agreement',
      due: addDays(acceptedAt, 5),
    },
    {
      who: 'organizer',
      text: 'Sign the agreement',
      due: addDays(acceptedAt, 7),
    },
    {
      who: 'organizer',
      text: 'Share the final event materials',
      due: before(-10),
    },
    {
      who: 'reviewer',
      text: 'Send the promo codes and banners',
      due: before(-7),
    },
    ...(offer.duties.includes('report')
      ? [{ who: 'organizer', text: 'Send a short report', due: before(14) }]
      : []),
    ...(offer.parts.cash
      ? [{ who: 'reviewer', text: 'Pay the cash', due: before(21) }]
      : []),
  ];
  const past = !!record.date && record.date < today();
  return list.map((task, n) => ({
    ...task,
    n,
    done:
      record.events.findLast((e) => e.type === 'task' && e.n === n)?.done ??
      !!(task.done || past),
  }));
}

export function deriveCase(record) {
  const { events } = record;
  const at = (type) => events.findLastIndex((e) => e.type === type);
  const last = (type) => events[at(type)] ?? null;
  const stage = MOVES[events.findLast((e) => MOVES[e.type]).type];
  const offers = events
    .filter((e) => e.type === 'offer')
    .map((e) => ({ ...e.offer, at: e.at }));
  const offer = offers.at(-1) ?? null;
  const versions = record.documents.filter(({ version }) => version != null);
  const isNewVersion = (e) =>
    !!e.documentId &&
    versions.some(({ id, version }) => id === e.documentId && version > 1);
  const analyzed = last('analysis');
  const evidence = events.findLastIndex(
    (e) => e.type === 'replied' || isNewVersion(e),
  );
  const evidenceSeq = events[evidence]?.seq ?? 0;
  const replied = last('replied');
  /* Over the limit: the offer waits until leadership has approved it */
  const isPending =
    at('approval') > Math.max(at('offer'), at('declined')) &&
    !isClosed({ stage });
  return {
    ...record,
    documentOnly: !!record.documentOnly,
    stage,
    offer,
    offers,
    versions,
    currentDocument: versions.at(-1),
    updatedAt: events.findLast((e) => MOVES[e.type] || e.type === 'message').at,
    questions: last('asked')?.questions ?? [],
    askedId: last('asked')?.id ?? null,
    wantsFile: !!last('asked')?.wantsFile,
    answers: events
      .filter((e) => e.type === 'replied')
      .flatMap((e) => e.answers),
    /* The last round that is complete: these answers belong to these questions */
    answered: replied && {
      questions:
        events.slice(0, at('replied')).findLast((e) => e.type === 'asked')
          ?.questions ?? [],
      answers: replied.answers,
    },
    analysis: {
      status: !analyzed
        ? 'pending'
        : analyzed.score == null
          ? 'missing'
          : 'scored',
      /* basedOn: the newest evidence when the run started. What arrived during the run is not in the result */
      evidenceSeq,
      stale:
        evidence > Math.max(at('analysis'), 0) ||
        (analyzed?.basedOn != null && evidenceSeq > analyzed.basedOn),
      id: analyzed?.analysisId ?? null,
      score: analyzed?.score ?? null,
      at: analyzed?.at ?? null,
      documentVersion: analyzed?.documentVersion ?? null,
      withAnswers: events
        .slice(0, at('analysis') + 1)
        .some((e) => e.type === 'replied'),
    },
    pendingApproval: isPending ? last('approval') : null,
    tasks:
      stage === 'accepted' ? tasksOf(record, last('accepted').at, offer) : [],
  };
}

/* Organizers get their own cases, without notes, unsent offers and the analysis */
export function viewFor(session, record) {
  if (session.role === 'reviewer') return deriveCase(record);
  if (record.ownerId !== session.accountId) return null;
  const view = deriveCase(record);
  for (const key of PRIVATE_FIELDS) delete view[key];
  return {
    ...view,
    events: view.events.filter(({ type }) => !PRIVATE.includes(type)),
  };
}

export const waitingFor = (since) =>
  daysBetween(since) ? many(daysBetween(since), 'day') : 'Since today';
export const lastEvent = (proposal, type) =>
  proposal.events.findLast((e) => e.type === type);
export const nameFromFile = (file) =>
  file
    .replace(/\.pdf$/i, '')
    .replace(/_/g, ' ')
    .trim() || 'Proposal';
export const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '') || 'proposal';
export const wishes = (proposal) => [
  ...(proposal.cash
    ? [['cash', `$${proposal.cash.toLocaleString('en-US')} cash`]]
    : []),
  ...proposal.asks,
];
export const GIFT_ICONS = {
  stage: 'image',
  booth: 'store',
  mc: 'mic',
  social: 'share-2',
  codes: 'ticket-percent',
  extra: 'gift',
  cash: 'banknote',
  ride: 'car',
  food: 'utensils',
  app: 'smartphone',
  more: 'package',
};

/* ---------- What a role sees first ---------- */
export const statusOf = (proposal, role) =>
  proposal.pendingApproval
    ? ['Waiting for approval', '', 'hourglass']
    : STAGES[proposal.stage][role];

/* A proposal opens at the place where the next step is */
export function nextStepPath(proposal, role) {
  const tab =
    role === 'reviewer'
      ? proposal.pendingApproval
        ? 'offer'
        : ({
            new: 'analysis',
            replied: 'analysis',
            asked: 'discussion',
            declined: '',
          }[proposal.stage] ?? 'offer')
      : ({
          offer: 'offer',
          accepted: 'offer',
          changes: 'offer',
          asked: 'discussion',
        }[proposal.stage] ?? '');
  return paths[role].proposal(proposal.id, tab);
}

/* The number next to the main item of the menu */
export const workload = (proposals, role) =>
  proposals.filter((p) =>
    role === 'reviewer' ? p.stage === 'new' : isYourTurn(p, role),
  ).length;

const NEWS = {
  reviewer: {
    sent: 'New proposal',
    replied: 'Reply received',
    changes: 'Changes requested',
    accepted: 'Offer accepted',
    declined: 'Offer declined',
    message: 'New message',
  },
  organizer: {
    offer: 'Grab sent you an offer',
    asked: 'Grab asked you questions',
    declined: 'Grab declined your proposal',
    message: 'New message from Grab',
  },
};
/* The newest entries by the other side */
export function newsFor(proposals, role) {
  return proposals
    .flatMap((proposal) =>
      proposal.events
        .filter((e) => e.by !== role && NEWS[role][e.type])
        .map((e) => ({
          id: e.id,
          seq: e.seq,
          at: e.at,
          proposalName: proposal.name,
          title:
            e.type === 'asked'
              ? `Grab asked ${e.questions.length} ${e.questions.length === 1 ? 'question' : 'questions'}`
              : NEWS[role][e.type],
          to:
            e.type === 'message'
              ? paths[role].proposal(proposal.id, 'discussion')
              : nextStepPath(proposal, role),
        })),
    )
    .sort(
      (a, b) =>
        b.at.slice(0, 10).localeCompare(a.at.slice(0, 10)) || b.seq - a.seq,
    )
    .slice(0, 5);
}

/* ---------- The queue ---------- */
export const SORTS = {
  waiting: [
    'Longest waiting',
    (a, b) =>
      isClosed(a) - isClosed(b) || a.updatedAt.localeCompare(b.updatedAt),
  ],
  /* Zero is a score. No score comes after it */
  score: [
    'Highest score',
    (a, b) => (b.analysis.score ?? -1) - (a.analysis.score ?? -1),
  ],
  date: [
    'Next event',
    (a, b) => dateRank(a) - dateRank(b) || a.date.localeCompare(b.date),
  ],
};
/* Ahead, then without a date, then past */
const dateRank = ({ date }) => (!date ? 1 : date >= today() ? 0 : 2);

/* The queue as its address says: ?stage=replied,asked&mine=1&sort=score */
export function readQueue(params) {
  return {
    stages: (params.get('stage') ?? '')
      .split(',')
      .filter((stage) => STAGES[stage]),
    mine: params.get('mine') === '1',
    sort: SORTS[params.get('sort')] ? params.get('sort') : 'waiting',
  };
}
export function queueSearch({ stages, mine, sort }) {
  const parts = [
    stages.length && `stage=${stages.join(',')}`,
    mine && 'mine=1',
    sort !== 'waiting' && `sort=${sort}`,
  ].filter(Boolean);
  return parts.length ? `?${parts.join('&')}` : '?';
}
export function queueRows(proposals, { stages, mine, sort }, accountId) {
  const inView = proposals.filter((p) => !mine || p.reviewer?.id === accountId);
  return {
    inView,
    shown: inView
      .filter((p) => !stages.length || stages.includes(p.stage))
      .sort(SORTS[sort][1]),
  };
}
