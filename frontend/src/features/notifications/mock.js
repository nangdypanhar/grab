import { createStore } from '../../shared/lib/storage.js';

const store = createStore('notifications', 1, () => ({ seen: {} }));
/* The first visit starts with a few unread entries. What is older counts as read */
const READ_BEFORE = { reviewer: '2026-12-26', organizer: '2026-12-23' };

export const getReadState = (session) => ({
  ids: store.read().seen[session.accountId] ?? [],
  before: READ_BEFORE[session.role],
});
export function markRead(session, ids) {
  store.update(({ seen }) => {
    seen[session.accountId] = [
      ...new Set([...(seen[session.accountId] ?? []), ...ids]),
    ];
  });
  return getReadState(session);
}
