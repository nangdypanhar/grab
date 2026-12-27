import { AppError } from '../../shared/api/errors.js';
import { createStore } from '../../shared/lib/storage.js';
import { now } from '../../shared/lib/format.js';

/* A draft belongs to one list of questions (askedId). Riverside Music Weekend starts with answers that were saved earlier */
const store = createStore('answer-drafts', 1, () => ({
  drafts: {
    'acc-sari/riverside-music-weekend': {
      askedId: 'riverside-music-weekend-3',
      answers: [
        'About 1,500 guests per day, so 3,000 over the weekend.',
        'Mostly people aged 18 to 35 from Phnom Penh: students, young workers and families.',
        'Your logo on the main stage, a booth at the entrance, and a Grab promo code on every ticket.',
      ],
      savedAt: '2026-12-24',
      sampleFile: 'Riverside_Music_Weekend_v2.pdf',
    },
  },
}));
const keyOf = (session, proposalId) => {
  if (session?.role !== 'organizer')
    throw new AppError(
      'forbidden',
      'Only the organizer can read these answers',
    );
  return `${session.accountId}/${proposalId}`;
};

export const getAnswerDraft = (session, proposalId) =>
  store.read().drafts[keyOf(session, proposalId)] ?? null;
export function saveAnswerDraft(session, proposalId, changes) {
  const key = keyOf(session, proposalId);
  return store.update(({ drafts }) => {
    if (!changes) {
      delete drafts[key];
      return null;
    }
    const same =
      drafts[key]?.askedId === changes.askedId ? drafts[key] : { answers: [] };
    drafts[key] = { ...same, ...changes, savedAt: now() };
    return drafts[key];
  });
}
