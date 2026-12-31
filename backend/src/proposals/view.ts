import type { StoredDocument } from '../documents/document.entity.js';
import type { ProposalEvent } from './event.entity.js';
import {
  evidenceSeqOf,
  lastMove,
  MOVES,
  PRIVATE_TYPES,
  stageOf,
} from './history.js';
import type { Proposal } from './proposal.entity.js';

/** A sent offer as a case shows it. */
export interface OfferSnapshot {
  id: string;
  version: number;
  at: string;
  parts: Record<string, { value: number; terms: string }>;
  duties: string[];
  note: string;
  total: number;
  labels?: { products: Record<string, string>; duties: Record<string, string> };
}

export interface CaseRecord {
  proposal: Proposal;
  events: ProposalEvent[];
  documents: StoredDocument[];
  offers: Map<string, OfferSnapshot>;
}

/* What an entry shows, by type. Anything not listed here never leaves the server */
function detail(
  event: ProposalEvent,
  offers: CaseRecord['offers'],
  staff: boolean,
) {
  const { data } = event;
  switch (event.type) {
    case 'offer': {
      const { at: _at, ...offer } = offers.get(event.offerId!)!;
      return { offer };
    }
    case 'changes':
      return { offerId: event.offerId, text: data.text };
    case 'accepted':
      return { offerId: event.offerId };
    case 'declined':
      return {
        ...(event.offerId ? { offerId: event.offerId } : {}),
        text: data.text,
        // Grab's reason codes are internal. The organizer gets the message
        ...(staff && data.reasons ? { reasons: data.reasons } : {}),
      };
    case 'analysis':
      return {
        analysisId: data.analysisId,
        score: data.score,
        documentVersion: data.documentVersion,
        basedOn: data.basedOn,
      };
    case 'replied':
      return { answers: data.answers ?? [] };
    case 'asked':
      return {
        questions: data.questions ?? [],
        wantsFile: !!data.wantsFile,
      };
    case 'message':
      return { text: data.text ?? '' };
    case 'note':
      return staff ? { text: data.text ?? '' } : {};
    default:
      return {};
  }
}

function analysisState(
  events: ProposalEvent[],
  versions: { id: string; version: number | null }[],
) {
  // A run that was overtaken while it ran stays in the history and is not the current one
  const at = events.findLastIndex(
    (e) => e.type === 'analysis' && !e.data.superseded,
  );
  const analyzed = events[at];
  const current = versions.at(-1);
  const evidenceSeq = current ? evidenceSeqOf(events, current) : 0;
  const evidence = events.findIndex((e) => e.seq === evidenceSeq);
  const data = analyzed?.data;
  return {
    status: !analyzed ? 'pending' : data!.score == null ? 'missing' : 'scored',
    evidenceSeq,
    stale:
      evidence > Math.max(at, 0) ||
      (data?.basedOn != null && evidenceSeq > data.basedOn),
    id: data?.analysisId ?? null,
    score: data?.score ?? null,
    at: analyzed?.at.toISOString() ?? null,
    documentVersion: data?.documentVersion ?? null,
    withAnswers: events.slice(0, at + 1).some((e) => e.type === 'replied'),
  };
}

/**
 * The case as one role reads it. The organizer shape is built from what is public,
 * so a new internal field cannot reach it by being forgotten.
 */
export function caseView(record: CaseRecord, staff: boolean) {
  const { proposal, events, offers } = record;
  const visible = staff
    ? events
    : events.filter((e) => !PRIVATE_TYPES.includes(e.type));
  const documents = [...record.documents]
    .sort((a, b) => a.version! - b.version!)
    .map((d) => ({
      id: d.id,
      name: d.originalName,
      size: d.byteSize,
      version: d.version,
      at: (
        events.find((e) => e.documentId === d.id)?.at ?? d.createdAt
      ).toISOString(),
    }));
  const sent = events
    .filter((e) => e.type === 'offer')
    .map((e) => offers.get(e.offerId!)!);
  const stage = stageOf(events);
  const lastAsked = events.findLast((e) => e.type === 'asked');
  const lastReplied = events.findLast((e) => e.type === 'replied');
  const assigned = events.findLast((e) => e.type === 'assign');
  return {
    id: proposal.id,
    ref: proposal.ref,
    ownerId: proposal.ownerId,
    name: proposal.name,
    org: proposal.org,
    contact: proposal.contact,
    // Nothing in the submission says these. They stay empty until there is evidence for them
    date: proposal.eventDate ?? '',
    place: '',
    people: null,
    crowd: '',
    gives: [],
    cash: 0,
    asks: [],
    budget: '',
    documentOnly: true,
    submittedAt: proposal.submittedAt.toISOString(),
    stage,
    updatedAt: (
      events.findLast((e) => MOVES[e.type] || e.type === 'message') ??
      lastMove(events)
    ).at.toISOString(),
    events: visible.map((e) => ({
      id: e.id,
      seq: e.seq,
      type: e.type,
      at: e.at.toISOString(),
      by: e.actorRole,
      actor: {
        id: staff || e.actorRole === 'organizer' ? e.actorId : '',
        name: e.actorName,
      },
      ...(e.documentId ? { documentId: e.documentId } : {}),
      ...detail(e, offers, staff),
    })),
    documents,
    versions: documents,
    currentDocument: documents.at(-1),
    questions: lastAsked?.data.questions ?? [],
    askedId: lastAsked?.id ?? null,
    wantsFile: !!lastAsked?.data.wantsFile,
    answers: events
      .filter((e) => e.type === 'replied')
      .flatMap((e) => e.data.answers ?? []),
    answered: lastReplied
      ? {
          questions:
            events
              .slice(
                0,
                events.findLastIndex((e) => e.type === 'replied') + 1,
              )
              .findLast((e) => e.type === 'asked')?.data.questions ?? [],
          answers: lastReplied.data.answers ?? [],
        }
      : null,
    offer: sent.at(-1) ?? null,
    offers: sent,
    tasks: [],
    ...(staff
      ? {
          analysis: analysisState(events, documents),
          pendingApproval: null,
          budgetNeedsApproval: false,
          reviewer: assigned
            ? { id: assigned.actorId, name: assigned.actorName }
            : null,
        }
      : {}),
  };
}
