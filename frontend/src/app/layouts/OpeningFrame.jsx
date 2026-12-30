import { useLocation } from 'react-router';
import { Loading, Skeleton } from '@/shared/ui/index.js';

const NAV = [
  ['w-24', 'w-28', 'w-20'],
  ['w-16', 'w-20'],
];

/* /reviewer/proposals is a list, /organizer/proposals is a home page, and one address more is a proposal */
function shapeOf(pathname) {
  const [role, area, id] = pathname.split('/').filter(Boolean);
  if (id && id !== 'new') return 'case';
  return role === 'reviewer' && area ? 'list' : 'home';
}

/* The frame of the app before the session is known: the same bars and places, so nothing jumps when it arrives */
export function OpeningFrame({ narrow }) {
  const { pathname } = useLocation();
  return (
    <div className={`app opening${narrow ? ' narrow' : ''}`}>
      <div className="sidebar" aria-hidden="true">
        <div className="logo">
          <img src="/logo.svg" alt="" width="176" height="26" />
        </div>
        {NAV.map((names, i) => (
          <div className="opening-nav" key={i}>
            {names.map((width) => (
              <div className="nav-item" key={width}>
                <Skeleton className="size-5 shrink-0" />
                <Skeleton className={`opening-name h-4 ${width}`} />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="main-col">
        <div className="topbar" aria-hidden="true">
          <Skeleton className="size-11 max-lg:hidden" />
          <Skeleton className="mr-auto h-11 w-95 max-w-1/2" />
          <Skeleton className="size-11" />
          <Skeleton className="ml-3 size-11 rounded-full" />
          <Skeleton className="h-4 w-24 max-sm:hidden" />
        </div>
        <main id="main">
          <Loading
            page={shapeOf(pathname)}
            label="Getting your proposals ready"
          />
        </main>
      </div>
    </div>
  );
}
