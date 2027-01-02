import { addDays, daysBetween, many, today } from '../../shared/lib/format.js';
import { paths } from '../../shared/lib/paths.js';
import { isMock } from '../../shared/api/mode.js';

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
    reviewer: ['Declined', 'no', 'circle-x'],
    organizer: ['Declined', 'no', 'circle-x'],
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
  if (isMock || tab !== 'analysis')
    return paths[role].proposal(proposal.id, tab);
  /* Live has no page for the analysis. The answers of the organizer are in the discussion */
  return paths[role].proposal(
    proposal.id,
    proposal.stage === 'replied' ? 'discussion' : '',
  );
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
const ALL_SORTS = {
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
  submitted: [
    'Latest submitted',
    (a, b) => b.submittedAt.localeCompare(a.submittedAt),
  ],
  date: [
    'Next event',
    (a, b) => dateRank(a) - dateRank(b) || a.date.localeCompare(b.date),
  ],
};
/* Live has no score to sort by */
export const SORTS = isMock
  ? ALL_SORTS
  : {
      waiting: ALL_SORTS.waiting,
      submitted: ALL_SORTS.submitted,
      date: ALL_SORTS.date,
    };
export const QUEUE_STAGES = Object.keys(STAGES);
/* Ahead, then without a date, then past */
const dateRank = ({ date }) => (!date ? 1 : date >= today() ? 0 : 2);

/* What an organizer has to answer first, then what Grab has, then what is finished */
const TURNS = [
  'offer',
  'asked',
  'changes',
  'replied',
  'new',
  'accepted',
  'declined',
];
export const OWN_SORTS = {
  turn: [
    'Your turn',
    (a, b) =>
      TURNS.indexOf(a.stage) - TURNS.indexOf(b.stage) ||
      a.date.localeCompare(b.date),
  ],
  updated: ['Last update', (a, b) => b.updatedAt.localeCompare(a.updatedAt)],
  submitted: SORTS.submitted,
  date: SORTS.date,
};
/* Organizers see one name for some stages: [name, stages] */
export const OWN_STAGES = Object.entries(
  Object.groupBy(Object.keys(STAGES), (stage) => STAGES[stage].organizer[0]),
);

/* Which event dates to show. custom takes a first and a last day, and either may be open */
export const WHEN = {
  30: 'Next 30 days',
  90: 'Next 90 days',
  past: 'Past events',
  none: 'No date yet',
  custom: 'Choose dates',
};
const isDay = (text) => /^\d{4}-\d\d-\d\d$/.test(text ?? '');
const onDate = ({ date }, { when, from, to }) => {
  if (!when) return true;
  if (when === 'none') return !date;
  if (when === 'custom') {
    if (!from && !to) return true;
    /* Days in the wrong order still mean the time between them */
    const [first, last] = from && to ? [from, to].sort() : [from, to];
    return !!date && (!first || date >= first) && (!last || date <= last);
  }
  if (!date) return false;
  if (when === 'past') return date < today();
  return date >= today() && date <= addDays(today(), Number(when));
};
/* score: none, or the lowest and the highest points, such as 60-79. Zero is a score */
const inScore = ({ analysis }, score) => {
  if (!score) return true;
  if (score === 'none') return analysis.score == null;
  const [low, high] = score.split('-').map(Number);
  return (
    analysis.score != null && analysis.score >= low && analysis.score <= high
  );
};
/* Every word has to be somewhere in the proposal, in any order */
const matches = ({ name, org, ref, contact }, q) => {
  const text = [name, org, ref, contact?.name, contact?.email]
    .join(' ')
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};

export const NO_FILTERS = {
  stages: [],
  mine: false,
  q: '',
  when: '',
  from: '',
  to: '',
  score: '',
  reviewer: '',
};
/* The first order is the one without a name in the address */
const firstOf = (sorts) => Object.keys(sorts)[0];
/* The queue as its address says: ?stage=replied,asked&mine=1&q=food&when=30&score=60-79&reviewer=none&sort=score&page=2 */
export function readQueue(params, sorts = SORTS) {
  const get = (key) => params.get(key) ?? '';
  const when = Object.hasOwn(WHEN, get('when')) ? get('when') : '';
  const day = (key) =>
    when === 'custom' && isDay(params.get(key)) ? params.get(key) : '';
  return {
    stages: get('stage')
      .split(',')
      .filter((stage) => STAGES[stage]),
    mine: get('mine') === '1',
    q: get('q'),
    when,
    from: day('from'),
    to: day('to'),
    score: /^(none|\d+-\d+)$/.test(get('score')) ? get('score') : '',
    reviewer: get('reviewer'),
    sort: Object.hasOwn(sorts, get('sort')) ? get('sort') : firstOf(sorts),
    page: /^[1-9]\d{0,5}$/.test(get('page')) ? Number(get('page')) : 1,
  };
}
export function queueSearch(
  { stages, mine, sort, page, ...view },
  sorts = SORTS,
) {
  const own = (key) =>
    view[key] && `${key}=${encodeURIComponent(view[key].trim())}`;
  const parts = [
    stages.length && `stage=${stages.join(',')}`,
    mine && 'mine=1',
    own('q'),
    own('when'),
    view.when === 'custom' && own('from'),
    view.when === 'custom' && own('to'),
    own('score'),
    own('reviewer'),
    sort !== firstOf(sorts) && `sort=${sort}`,
    page > 1 && `page=${page}`,
  ].filter(Boolean);
  return parts.length ? `?${parts.join('&')}` : '?';
}
export const PAGE_SIZE = 10;
/* One page of the rows. A page after the last one shows the last one */
export function pageOf(rows, wanted) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(wanted, pages);
  const first = (page - 1) * PAGE_SIZE;
  return { page, pages, first, rows: rows.slice(first, first + PAGE_SIZE) };
}
/* inView: everything but the stage, for the numbers on the stages */
export function queueRows(proposals, view, accountId, sorts = SORTS) {
  const { stages, mine, q, score, reviewer, sort } = {
    ...NO_FILTERS,
    ...view,
  };
  const inView = proposals.filter(
    (p) =>
      (!mine || p.reviewer?.id === accountId) &&
      (!reviewer || (p.reviewer?.id ?? 'none') === reviewer) &&
      (!q.trim() || matches(p, q.trim())) &&
      onDate(p, view) &&
      inScore(p, score),
  );
  return {
    inView,
    shown: inView
      .filter((p) => !stages.length || stages.includes(p.stage))
      .sort(sorts[sort][1]),
  };
}
