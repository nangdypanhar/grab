import { useRef } from 'react';
import { Link } from 'react-router';
import { Icon, IconButton } from '@/shared/ui/index.js';
import { day } from '@/shared/lib/index.js';
import { useReadState } from '../hooks/useReadState.js';
import '../notifications.css';

export function NotificationBell({ session, items }) {
  const pop = useRef(null);
  const { isUnread, markRead } = useReadState(session);
  const unread = items.filter(isUnread);
  const toggle = (event) => {
    if (event.newState === 'open' && unread.length)
      markRead(unread.map(({ id }) => id));
  };
  return (
    <>
      <IconButton className="bell" type="button" popoverTarget="bell">
        <Icon name="bell" />
        {unread.length > 0 && (
          <span className="badge" aria-hidden="true">
            {unread.length}
          </span>
        )}
        <span className="sr">
          Notifications{unread.length > 0 && `, ${unread.length} unread`}
        </span>
      </IconButton>
      <div ref={pop} className="pop" id="bell" popover="auto" onToggle={toggle}>
        <h2>Notifications</h2>
        {items.map((item) => (
          <Link
            key={item.id}
            to={item.to}
            onClick={() => pop.current.hidePopover()}
          >
            <b>{item.title}</b>
            <small>
              {item.proposalName}, {day(item.at)}
            </small>
          </Link>
        ))}
        {!items.length && <p className="muted">Nothing new</p>}
      </div>
    </>
  );
}
