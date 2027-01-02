import { AppError } from '../../shared/api/errors.js';
import { createStore } from '../../shared/lib/storage.js';
import { now } from '../../shared/lib/format.js';
import {
  deriveCase,
  mayCommit,
  nameFromFile,
  slug,
  viewFor as viewOf,
} from './model.js';
import fixtures from './fixtures.json' with { type: 'json' };

/* The one record of every case in the demo. Drafts belong to an account and are not cases yet */
const store = createStore('proposals', 1, () => ({
  seq: 0,
  records: fixtures,
  drafts: {},
}));

/* The sample entries only have a date. They get a time in the working hours of Phnom Penh, one after the other */
const withTimes = (record) => {
  const start = 60 + ((Number(record.ref.replace(/\D/g, '')) * 37) % 180);
  return {
    ...record,
    events: record.events.map((event, i) => {
      if (event.at.length > 10) return event;
      const minutes = start + i * 43;
      const time = [Math.floor(minutes / 60), minutes % 60]
        .map((n) => String(n).padStart(2, '0'))
        .join(':');
      return { ...event, at: `${event.at}T${time}:00.000Z` };
    }),
  };
};
const viewFor = (session, record) => viewOf(session, withTimes(record));

const conflict = (message) => new AppError('conflict', message);
const requireRole = (session, role) => {
  if (session?.role !== role)
    throw new AppError('forbidden', `Only ${role}s can do this`);
};

export function listProposals(session) {
  return store
    .read()
    .records.map((record) => viewFor(session, record))
    .filter(Boolean);
}
export function getProposal(session, id) {
  const record = store.read().records.find((item) => item.id === id);
  return record ? viewFor(session, record) : null;
}

/* ---------- Commands. Each adds one entry, and the same command never counts twice ---------- */
function addDocument(record, session, document, at) {
  const { stage } = deriveCase(record);
  /* A PDF from the organizer is a new version of the proposal, until the partnership is agreed. Old versions stay */
  const isVersion = session.role === 'organizer' && stage !== 'accepted';
  const newest = Math.max(
    ...record.documents.map(({ version }) => version ?? 0),
  );
  record.documents.push({
    id: document.id,
    name: document.name,
    size: document.size,
    version: isVersion ? newest + 1 : null,
    at,
  });
  return document.id;
}

export function commitCaseEvent(
  session,
  { proposalId, type, data, commandId },
) {
  return store.update((state) => {
    const record = state.records.find((item) => item.id === proposalId);
    if (!record || !viewFor(session, record))
      throw new AppError('not-found', 'This proposal was not found');
    if (record.events.some((event) => event.commandId === commandId))
      return viewFor(session, record);

    const current = deriveCase(record);
    if (!mayCommit(session.role, type, current.stage))
      throw conflict(
        'This is no longer possible. The proposal has moved on, reload to see its new state',
      );
    const at = now();
    const { document, terms, approvalId, ...fields } = data;
    const event = {
      id: `${record.id}-${record.events.length + 1}`,
      seq: state.seq + 1,
      commandId,
      type,
      at,
      by: session.role,
      actor: { id: session.accountId, name: session.name },
      ...fields,
    };

    if (
      session.role === 'organizer' &&
      ['accepted', 'changes', 'declined'].includes(type) &&
      data.offerId !== current.offer.id
    ) {
      throw conflict(
        'Grab has sent a newer offer. Reload the page to read it before you answer',
      );
    }
    if (current.pendingApproval && ['asked', 'approval'].includes(type))
      throw conflict('An offer for this proposal is waiting for approval');
    if (type === 'approval') event.terms = terms;
    if (type === 'offer') {
      const pending = current.pendingApproval;
      if (pending ? pending.id !== approvalId : approvalId)
        throw conflict('This offer is not the one that waits for approval');
      const version = current.offers.length + 1;
      event.offer = {
        id: `${record.id}-offer-${version}`,
        version,
        ...(pending ? pending.terms : terms),
      };
    }
    if (type === 'assign')
      record.reviewer = { id: session.accountId, name: session.name };
    if (document) event.documentId = addDocument(record, session, document, at);

    state.seq = event.seq;
    record.events.push(event);
    return viewFor(session, record);
  });
}

export function submitProposal(session, { submissionId, contact, document }) {
  requireRole(session, 'organizer');
  return store.update((state) => {
    const sent = state.records.find(
      (record) =>
        record.submissionId === submissionId &&
        record.ownerId === session.accountId,
    );
    if (sent) return viewFor(session, sent);
    const { org, ...person } = contact;
    const name = nameFromFile(document.name);
    const taken = new Set(state.records.map(({ id }) => id));
    /* "new" is the address of the form */
    taken.add('new');
    let id = slug(name);
    for (let n = 2; taken.has(id); n += 1) id = `${slug(name)}-${n}`;
    const at = now();
    const ref = `GP-${Math.max(...state.records.map((record) => Number(record.ref.slice(3)))) + 1}`;
    state.seq += 1;
    const record = {
      id,
      ref,
      submissionId,
      ownerId: session.accountId,
      name,
      org,
      contact: person,
      documentOnly: true,
      submittedAt: at,
      reviewer: null,
      /* Nothing in the form says these. They stay empty until there is evidence for them */
      date: '',
      place: '',
      people: null,
      crowd: '',
      gives: [],
      cash: 0,
      asks: [],
      budget: '',
      budgetNeedsApproval: false,
      documents: [
        {
          id: document.id,
          name: document.name,
          size: document.size,
          version: 1,
          at,
        },
      ],
      events: [
        {
          id: `${id}-1`,
          seq: state.seq,
          type: 'sent',
          at,
          by: 'organizer',
          actor: { id: session.accountId, name: session.name },
          documentId: document.id,
        },
      ],
    };
    state.records.push(record);
    delete state.drafts[session.accountId];
    return viewFor(session, record);
  });
}

/* ---------- The proposal that is not sent yet ---------- */
export const getDraft = (session) =>
  store.read().drafts[session.accountId] ?? null;
export function saveDraft(session, changes) {
  return store.update(({ drafts }) => {
    drafts[session.accountId] = {
      submissionId: crypto.randomUUID(),
      ...drafts[session.accountId],
      ...changes,
    };
    return drafts[session.accountId];
  });
}

/* For the walkthrough on the start page: which kinds of entries a case has */
export const getTrail = (id) =>
  store
    .read()
    .records.find((record) => record.id === id)
    .events.map(({ type }) => type);
