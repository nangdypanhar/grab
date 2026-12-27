import { useEffect } from 'react';
import { Link, useNavigationType, useSearchParams } from 'react-router';
import {
  Avatar,
  Button,
  ButtonLink,
  FilterLinks,
  ReadState,
} from '@/shared/ui/index.js';
import { daysBetween, many } from '@/shared/lib/index.js';
import {
  SORTS,
  STAGES,
  isClosed,
  nextStepPath,
  queueRows,
  queueSearch,
  readQueue,
  waitingFor,
} from '../model.js';
import { useProposals } from '../hooks/useProposals.js';
import { DateTile, StatusTag } from './CaseBits.jsx';

function QueueRow({ proposal, renderScore }) {
  const { reviewer } = proposal;
  return (
    <tr>
      <th scope="row">
        <Link className="event" to={nextStepPath(proposal, 'reviewer')}>
          <DateTile date={proposal.date} />
          <span className="event-text">
            <b>{proposal.name}</b>
            <span className="muted">{proposal.org}</span>
          </span>
        </Link>
      </th>
      <td>
        <StatusTag proposal={proposal} role="reviewer" />
      </td>
      <td>{renderScore(proposal.analysis)}</td>
      <td>
        {isClosed(proposal) ? (
          <span className="muted">Closed</span>
        ) : (
          <>
            {daysBetween(proposal.updatedAt) > 0 && (
              <span className="small-only">Waiting </span>
            )}
            {waitingFor(proposal.updatedAt)}
          </>
        )}
      </td>
      <td>
        <span className="who">
          <Avatar name={reviewer?.name} light={!reviewer} size="small" />
          {reviewer?.name ?? 'Not assigned'}
        </span>
      </td>
    </tr>
  );
}

/* What the reader chose last. Links to the queue bring it back, a shared address and Back stay as they are */
let last = { mine: false, sort: 'waiting' };

/* Filter, order and "Only mine" live in the address, so a view can be shared and Back returns to it */
export function ProposalQueue({ session, renderScore }) {
  const [params, setParams] = useSearchParams();
  const byLink = useNavigationType() !== 'POP';
  const query = useProposals(session);
  const { stages, mine, sort } = readQueue(params);
  const forgotten =
    byLink &&
    !params.has('mine') &&
    !params.has('sort') &&
    (last.mine !== mine || last.sort !== sort);
  useEffect(() => {
    if (forgotten)
      setParams(queueSearch({ stages, ...last }).slice(1), {
        replace: true,
        preventScrollReset: true,
      });
  });
  if (!query.data) return <ReadState query={query} />;
  const view = { stages, mine, sort };
  const { inView, shown } = queueRows(query.data, view, session.accountId);
  const search = (change) => queueSearch({ ...view, ...change });
  const change = (next) => {
    last = { mine, sort, ...next };
    setParams(search(next).slice(1), {
      replace: true,
      preventScrollReset: true,
    });
  };
  const filters = ['', ...Object.keys(STAGES)];
  return (
    <>
      <div className="head">
        <div>
          <h1>Proposals</h1>
          <p role="status">{many(shown.length, 'proposal')}</p>
        </div>
        <div className="specs">
          <Button
            icon={view.mine ? 'check' : 'user-round'}
            aria-pressed={view.mine}
            onClick={() => change({ mine: !view.mine })}
          >
            Only mine
          </Button>
          <div className="pick-one">
            <label className="sr" htmlFor="sort">
              Order
            </label>
            <select
              id="sort"
              value={view.sort}
              onChange={(event) => change({ sort: event.target.value })}
            >
              {Object.entries(SORTS).map(([key, [name]]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <FilterLinks
        label="Stage"
        items={filters.map((stage) => ({
          name: stage ? STAGES[stage].reviewer[0] : 'All',
          to: search({ stages: stage ? [stage] : [] }),
          count: stage
            ? inView.filter((p) => p.stage === stage).length
            : inView.length,
          current: stage ? view.stages.includes(stage) : !view.stages.length,
        }))}
      />
      <section className="card">
        {shown.length ? (
          <table className="table">
            <caption className="sr">
              {view.stages
                .map((stage) => STAGES[stage].reviewer[0])
                .join(' and ') || 'All proposals'}
              , {SORTS[view.sort][0].toLowerCase()} first
            </caption>
            <thead>
              <tr>
                {['Event', 'Status', 'AI score', 'Waiting', 'Reviewer'].map(
                  (name) => (
                    <th key={name} scope="col">
                      {name}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {shown.map((proposal) => (
                <QueueRow
                  key={proposal.id}
                  proposal={proposal}
                  renderScore={renderScore}
                />
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty">
            <h2 className="big-name">Nothing here</h2>
            <p>
              {view.mine
                ? 'You have no proposals at this stage'
                : 'No proposal is at this stage'}
            </p>
            <ButtonLink to={search({ stages: [] })}>
              Show all {inView.length}
            </ButtonLink>
          </div>
        )}
      </section>
    </>
  );
}
