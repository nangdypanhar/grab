// Discussion thread helpers shared by App state updates and both discussion views.

export const DEFAULT_QUESTIONS = [
  'What specific benefits will Grab receive from this partnership?',
  'What promotional opportunities can your event provide?',
  'Can you provide more details about the expected audience reach?',
];

// Full message history; falls back to older data that only stored the latest exchange.
export function getThread(event) {
  if (event.discussion?.length) return event.discussion;
  const thread = [];
  if (event.lifecycle === 'waiting' || event.organizerResponse) {
    thread.push({
      from: 'grab',
      questions: event.clarification?.questions?.length ? event.clarification.questions : DEFAULT_QUESTIONS,
      requestDocs: event.clarification?.requestDocs,
    });
  }
  if (event.organizerResponse) {
    thread.push({ from: 'organizer', ...event.organizerResponse, at: event.organizerResponse.respondedAt });
  }
  if (event.offer) thread.push({ from: 'grab', kind: 'offer', offer: event.offer });
  return thread;
}

// Unread = messages from the other side newer than when this viewer last opened Discussion.
// Seed messages without a timestamp count as already read.
export function unreadCount(event, viewer) {
  const mine = viewer === 'admin' ? 'grab' : 'organizer';
  const seen = event.seen?.[viewer] || '';
  return getThread(event).filter(m => m.from !== mine && m.at && m.at > seen).length;
}

export function markSeen(event, viewer) {
  return { seen: { ...(event.seen || {}), [viewer]: new Date().toISOString() } };
}
