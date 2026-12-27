import { AppError } from '../../shared/api/errors.js';
import { createStore } from '../../shared/lib/storage.js';

/* Offers that are not sent yet. A sent offer is an entry of the case */
const store = createStore('offer-drafts', 1, () => ({ drafts: {} }));
const reviewersOnly = (session) => {
  if (session?.role !== 'reviewer')
    throw new AppError('forbidden', 'Only reviewers can see offer drafts');
};

const keyOf = (proposalId, own) => (own ? `${proposalId}/own` : proposalId);

export function getDraft(session, proposalId, own) {
  reviewersOnly(session);
  return store.read().drafts[keyOf(proposalId, own)] ?? null;
}
export function saveDraft(session, proposalId, draft, own) {
  reviewersOnly(session);
  store.update(({ drafts }) => {
    if (draft) drafts[keyOf(proposalId, own)] = draft;
    else
      for (const kind of [true, false]) delete drafts[keyOf(proposalId, kind)];
  });
  return draft;
}
