import { useEffect } from 'react';
import { useReadState } from './useReadState.js';

const TALK = ['message', 'asked', 'replied'];

/* How many entries of the discussion this person has not read. isOpen: the discussion is on
   the screen, so they count as read, but only while the browser tab is in view */
export function useUnreadTalk(session, events = [], isOpen) {
  const { isUnread, markRead } = useReadState(session);
  const unread = events
    .filter(
      (e) => TALK.includes(e.type) && e.by !== session.role && isUnread(e),
    )
    .map((e) => e.id);
  const key = unread.join();
  useEffect(() => {
    if (!isOpen || !key) return undefined;
    const read = () => {
      if (document.visibilityState === 'visible') markRead(key.split(','));
    };
    read();
    document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, [isOpen, key, markRead]);
  return isOpen ? 0 : unread.length;
}
