import { Link } from 'react-router';
import { Icon } from './Icon.jsx';

/* The first, the last and the pages around this one. A gap is null */
function numbers(page, pages) {
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) < 2,
  );
  return near.flatMap((n, i) => (i && n - near[i - 1] > 1 ? [null, n] : [n]));
}

function Step({ to, icon, name, onTurn }) {
  const face = (
    <>
      <Icon name={icon} />
      <span className="sr">{name}</span>
    </>
  );
  return to ? (
    <Link to={to} onClick={onTurn}>
      {face}
    </Link>
  ) : (
    <span className="is-off" aria-hidden="true">
      <Icon name={icon} />
    </span>
  );
}

/* Pages are links, so they can be shared and Back works. linkTo(page) gives the address */
export function Pagination({ label, page, pages, linkTo, onTurn, children }) {
  return (
    <div className="pager">
      <p className="muted">{children}</p>
      {pages > 1 && (
        <nav aria-label={label}>
          <Step
            to={page > 1 && linkTo(page - 1)}
            icon="chevron-left"
            name="Previous page"
            onTurn={onTurn}
          />
          {numbers(page, pages).map((n, i) =>
            n ? (
              <Link
                key={n}
                to={linkTo(n)}
                aria-label={`Page ${n}`}
                aria-current={n === page ? 'page' : undefined}
                onClick={onTurn}
              >
                {n}
              </Link>
            ) : (
              <span key={`gap-${i}`} aria-hidden="true">
                …
              </span>
            ),
          )}
          <Step
            to={page < pages && linkTo(page + 1)}
            icon="chevron-right"
            name="Next page"
            onTurn={onTurn}
          />
        </nav>
      )}
    </div>
  );
}
