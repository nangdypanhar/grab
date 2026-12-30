import { useEffect, useRef, useState } from 'react';
import {
  Navigate,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
} from 'react-router';
import { ReadState } from '@/shared/ui/index.js';
import { createStore, paths } from '@/shared/lib/index.js';
import { useSessionQuery } from '@/features/identity/index.js';
import { useProposals, newsFor, workload } from '@/features/proposals/index.js';
import { SessionContext } from '../session.js';
import { WrongRole } from '../screens/Problems.jsx';
import { OpeningFrame } from './OpeningFrame.jsx';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

const sidebarStore = createStore('sidebar', 1, () => ({ open: true }));

/* Every page keeps the sidebar as the person left it, also after a reload */
function useSidebar() {
  const [open, setOpen] = useState(() => sidebarStore.read().open !== false);
  const toggle = () => {
    setOpen(!open);
    try {
      sidebarStore.update((value) => {
        value.open = !open;
      });
    } catch {
      /* blocked storage: the choice lasts until the page is closed */
    }
  };
  return [open, toggle];
}

/* A new page starts at its main part, as after a normal page load. The first page keeps the focus of the browser */
function useFocusOnNewPage(main, pathname) {
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    if (!main.current.contains(document.activeElement))
      main.current.focus({ preventScroll: true });
  }, [main, pathname]);
}

function Frame({ role, session }) {
  const location = useLocation();
  const { pathname } = location;
  const { review } = useMatches().at(-1).handle ?? {};
  const [sidebarOpen, toggleSidebar] = useSidebar();
  /* The menu is open for one visit of a page. Every navigation, also Back, brings a new location and closes it */
  const [menuAt, setMenuAt] = useState(null);
  const menuOpen = menuAt === location;
  const proposals = useProposals(session).data ?? [];
  const main = useRef(null);
  useFocusOnNewPage(main, pathname);
  useEffect(() => {
    const wide = matchMedia('(min-width: 640px)');
    const close = () => setMenuAt(null);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);
  return (
    <div
      className={`app ${role}${sidebarOpen ? '' : ' narrow'}${menuOpen ? ' menu-open' : ''}`}
    >
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          main.current.focus();
        }}
      >
        Skip to content
      </a>
      <Sidebar
        role={role}
        session={session}
        count={workload(proposals, role)}
        menuOpen={menuOpen}
      />
      <div className="main-col">
        <Topbar
          role={role}
          session={session}
          proposals={proposals}
          news={newsFor(proposals, role)}
          sidebarOpen={sidebarOpen}
          onSidebar={toggleSidebar}
          menuOpen={menuOpen}
          onMenu={(open) => setMenuAt(open ? location : null)}
        />
        <main
          id="main"
          ref={main}
          tabIndex={-1}
          className={review ? 'review' : undefined}
          inert={menuOpen}
        >
          <Outlet />
        </main>
      </div>
      <ScrollRestoration
        getKey={({ pathname: path, search, key }) =>
          path === paths.reviewer.queue ? path + search : key
        }
      />
    </div>
  );
}

/* Everything below needs a session of this role. Live, the backend checks it again for every request */
export function RoleLayout({ role }) {
  const query = useSessionQuery();
  const location = useLocation();
  if (query.isPending)
    return <OpeningFrame narrow={sidebarStore.read().open === false} />;
  if (query.isError)
    return (
      <main id="main" className="door-closed">
        <ReadState query={query} />
      </main>
    );
  const session = query.data;
  if (!session)
    return (
      <Navigate
        to={`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  if (session.role !== role) return <WrongRole role={role} session={session} />;
  return (
    <SessionContext value={session}>
      <Frame key={session.accountId} role={role} session={session} />
    </SessionContext>
  );
}
