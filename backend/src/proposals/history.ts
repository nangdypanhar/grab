import type { ProposalEvent } from './event.entity.js';

export type Stage =
  'new' | 'asked' | 'replied' | 'offer' | 'changes' | 'accepted' | 'declined';

/* The entries that move a proposal to another stage. All others leave it where it is */
export const MOVES: Partial<Record<ProposalEvent['type'], Stage>> = {
  sent: 'new',
  asked: 'asked',
  replied: 'replied',
  offer: 'offer',
  changes: 'changes',
  accepted: 'accepted',
  declined: 'declined',
};
/* Organizers never receive these */
export const PRIVATE_TYPES = ['note', 'approval', 'analysis', 'assign'];

/**
 * seq of the newest entry that changed what there is to judge: a reply, or a later file.
 * Offers, assignment and results do not. `current` is the newest PDF of the case.
 */
export function evidenceSeqOf(
  events: ProposalEvent[],
  current: { id: string; version: number | null },
) {
  return (
    events.findLast(
      (e) =>
        e.type === 'replied' ||
        (current.version! > 1 && e.documentId === current.id),
    )?.seq ?? 0
  );
}

export const lastMove = (events: ProposalEvent[]) =>
  events.findLast((event) => MOVES[event.type])!;
export const stageOf = (events: ProposalEvent[]) =>
  MOVES[lastMove(events).type]!;
