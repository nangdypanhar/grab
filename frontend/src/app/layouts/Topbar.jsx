import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Avatar, Icon, IconButton } from '@/shared/ui/index.js';
import { paths } from '@/shared/lib/index.js';
import { NotificationBell } from '@/features/notifications/index.js';
import { Search } from './Search.jsx';

export function Topbar({
  role,
  session,
  proposals,
  news,
  sidebarOpen,
  onSidebar,
  menuOpen,
  onMenu,
}) {
  const menu = useRef(null);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (event) => {
      if (event.key === 'Escape') {
        onMenu(false);
        menu.current.focus();
      }
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [menuOpen, onMenu]);
  return (
    <header className="topbar">
      <IconButton
        className="side-btn"
        type="button"
        data-tip={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        aria-expanded={sidebarOpen}
        aria-controls="sidebar"
        onClick={onSidebar}
      >
        <Icon name={sidebarOpen ? 'panel-left-close' : 'panel-left-open'} />
        <span className="sr">Sidebar</span>
      </IconButton>
      <IconButton
        ref={menu}
        className="menu-btn"
        type="button"
        aria-expanded={menuOpen}
        aria-controls="sidebar"
        onClick={() => onMenu(!menuOpen)}
      >
        <Icon name={menuOpen ? 'x' : 'menu'} />
        <span className="sr">Menu</span>
      </IconButton>
      <Link className="logo-top" to={paths[role].home}>
        <img
          src="/logo.svg"
          alt="Grab Partnership, home"
          width="150"
          height="22"
        />
      </Link>
      <Search role={role} proposals={proposals} />
      <NotificationBell session={session} items={news} />
      <Link className="person" to={paths[role].account}>
        <Avatar name={session.name} />
        <span>
          <b>{session.name}</b>
          <small>{role === 'reviewer' ? 'Reviewer' : session.org}</small>
        </span>
      </Link>
    </header>
  );
}
