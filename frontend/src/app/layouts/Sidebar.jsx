import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Icon } from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { paths, stageQuery } from '@/shared/lib/index.js';
import { useSignOut } from '@/features/identity/index.js';

const { organizer, reviewer } = paths;
/* [address, icon, name, the page is one of its own] */
const MENU = {
  organizer: {
    home: [organizer.home, 'my proposals'],
    main: [
      [organizer.home, 'layout-dashboard', 'My proposals'],
      [organizer.newProposal, 'file-plus', 'New proposal'],
      [organizer.howItWorks, 'book-open', 'How it works'],
    ],
    general: [[organizer.account, 'circle-user-round', 'Account']],
    counted: organizer.home,
  },
  reviewer: {
    home: [reviewer.home, 'overview'],
    main: [
      [reviewer.home, 'layout-dashboard', 'Overview'],
      [reviewer.queue + stageQuery('new'), 'files', 'Proposals'],
      [reviewer.people, 'users', 'People'],
    ],
    general: [
      [reviewer.account, 'circle-user-round', 'Account'],
      [reviewer.help, 'life-buoy', 'Help'],
    ],
    counted: reviewer.queue + stageQuery('new'),
  },
};

/* The most specific address wins: a proposal belongs to "Proposals", the form to "New proposal" */
function currentOf(items, pathname) {
  const inside = items
    .map(([to]) => to)
    .filter((to) => {
      const base = to.split('?')[0];
      return pathname === base || pathname.startsWith(`${base}/`);
    });
  return inside.sort((a, b) => b.length - a.length)[0];
}

/* Live: the score is the only thing Help explains, and only admins manage people */
const offered =
  (session) =>
  ([to]) =>
    isMock ||
    (to !== reviewer.help &&
      (to !== reviewer.people ||
        !!session.permissions?.includes('people:manage')));

export function Sidebar({ role, session, count, menuOpen }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const [hideLabels, setHideLabels] = useState(false);
  const { home, counted, ...menu } = MENU[role];
  const main = menu.main.filter(offered(session));
  const general = menu.general.filter(offered(session));
  const current = currentOf([...main, ...general], pathname);
  /* On the icon sidebar, Escape hides the name until the pointer or the focus moves on */
  useEffect(() => {
    const hide = (event) => {
      if (event.key === 'Escape') setHideLabels(true);
    };
    document.addEventListener('keydown', hide);
    return () => document.removeEventListener('keydown', hide);
  }, []);
  useEffect(() => {
    if (menuOpen) document.querySelector('.nav-item').focus();
  }, [menuOpen]);
  const show = () => setHideLabels(false);
  const item = ([to, icon, name]) => (
    <li key={to}>
      <Link
        className="nav-item"
        to={to}
        aria-current={
          to === current
            ? pathname === to.split('?')[0]
              ? 'page'
              : 'true'
            : undefined
        }
      >
        <Icon name={icon} />
        <span>{name}</span>
        {to === counted && count > 0 && (
          <b className="nav-count">
            {count}
            <span className="sr">
              {' '}
              {role === 'reviewer'
                ? 'to review'
                : count === 1
                  ? 'needs your action'
                  : 'need your action'}
            </span>
          </b>
        )}
      </Link>
    </li>
  );
  return (
    <aside
      className={`sidebar${hideLabels ? ' no-labels' : ''}`}
      id="sidebar"
      onMouseOver={show}
      onFocus={show}
    >
      <Link className="logo" to={home[0]}>
        <img
          src="/logo.svg"
          alt={`Grab Partnership, ${home[1]}`}
          width="176"
          height="26"
        />
      </Link>
      <nav aria-label="Main">
        <p className="nav-title" id="nav-menu">
          Menu
        </p>
        <ul aria-labelledby="nav-menu">{main.map(item)}</ul>
        <p className="nav-title" id="nav-general">
          General
        </p>
        <ul aria-labelledby="nav-general">
          {general.map(item)}
          <li>
            <button
              className="nav-item"
              type="button"
              onClick={() =>
                signOut.mutate(undefined, {
                  onSuccess: () =>
                    navigate(paths.signIn, { viewTransition: true }),
                })
              }
            >
              <Icon name="log-out" />
              <span>Sign out</span>
            </button>
          </li>
        </ul>
      </nav>
    </aside>
  );
}
