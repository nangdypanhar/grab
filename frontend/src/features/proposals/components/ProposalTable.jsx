import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import {
  Card,
  Button,
  EmptyState,
  Icon,
  Pagination,
} from '@/shared/ui/index.js';
import { many } from '@/shared/lib/index.js';
import { pageOf } from '../model.js';

const arrow = (isOn, direction) =>
  !isOn
    ? 'chevrons-up-down'
    : direction === 'ascending'
      ? 'chevron-up'
      : 'chevron-down';

/* The table of both roles, one page at a time.
   columns: [title, the order it stands for, how that order runs]. search(change) gives the address of another view.
   lead: a row before the first one, such as a draft. It is not counted.
   inView: how many rows there are without the filter on the stage, total: without any filter */
export function ProposalTable({
  card,
  className = '',
  title,
  caption,
  columns,
  view,
  shown,
  inView,
  total,
  search,
  onSort,
  onAllStages,
  onClear,
  renderRow,
  lead,
}) {
  const { page, pages, first, rows } = pageOf(shown, view.page);
  const Box = card ? Card : 'section';
  const box = useRef(null);
  const turned = useRef(false);
  /* A new page is read from its first row. This runs after the scroll position of the address came back */
  useEffect(() => {
    if (!turned.current) return;
    turned.current = false;
    box.current.focus({ preventScroll: true });
    box.current.scrollIntoView({ block: 'start' });
  }, [view.page]);
  const turn = (event) => {
    /* Not for a link that opens in a new tab, or the page that is open */
    const isHere = event.currentTarget.ariaCurrent === 'page';
    turned.current =
      !isHere && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  };
  return (
    <Box
      className={`queue ${className}`}
      ref={box}
      tabIndex={-1}
      aria-label={title}
    >
      {shown.length || lead ? (
        <>
          <table className="table">
            <caption className="sr">{caption}</caption>
            <thead>
              <tr>
                {columns.map(([name, order, direction]) => (
                  <th
                    key={name}
                    scope="col"
                    aria-sort={
                      order && order === view.sort ? direction : undefined
                    }
                  >
                    {order ? (
                      <Link
                        className="order"
                        to={search({ sort: order })}
                        replace
                        preventScrollReset
                        onClick={() => onSort?.(order)}
                      >
                        {name}
                        <Icon name={arrow(order === view.sort, direction)} />
                      </Link>
                    ) : (
                      name
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page === 1 && lead}
              {rows.map((row) => renderRow(row, search({ page })))}
            </tbody>
          </table>
          {shown.length > 0 && (
            <Pagination
              label="Pages"
              page={page}
              pages={pages}
              linkTo={(n) => search({ page: n })}
              onTurn={turn}
            >
              {first + 1}–{first + rows.length} of{' '}
              {many(shown.length, 'proposal')}
            </Pagination>
          )}
        </>
      ) : (
        <EmptyState
          icon="search"
          title="No proposals found"
          level="h3"
          action={
            inView ? (
              <Button onClick={onAllStages}>Show all {inView}</Button>
            ) : (
              <Button onClick={onClear}>Clear filters</Button>
            )
          }
        >
          {!inView
            ? 'No proposal matches the filters'
            : inView < total
              ? 'No proposal at this stage matches the filters'
              : 'No proposal is at this stage'}
        </EmptyState>
      )}
    </Box>
  );
}
