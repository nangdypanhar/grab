import { useEffect } from 'react';
import { Link, useNavigationType, useSearchParams } from 'react-router';
import {
  Avatar,
  Button,
  FilterLinks,
  ReadState,
  Select,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { dayTime, daysBetween, many } from '@/shared/lib/index.js';
import {
  NO_FILTERS,
  QUEUE_STAGES,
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
import { openedFrom } from '../queueReturn.js';
import { DateTile, StatusTag } from './CaseBits.jsx';
import { ProposalTable } from './ProposalTable.jsx';
import { QueueFilters } from './QueueFilters.jsx';

/* [title, the order it stands for, how that order runs] */
const COLUMNS = [
  ['Proposal', 'date', 'ascending'],
  ['Status'],
  ['AI score', 'score', 'descending'],
  ['Waiting', 'waiting', 'descending'],
  ['Reviewer'],
  ['Submitted at', 'submitted', 'descending'],
];
/* Live has no AI score */
const columns = COLUMNS.filter(([name]) => isMock || name !== 'AI score');

function QueueRow({ proposal, renderScore, onOpen }) {
  const { reviewer } = proposal;
  return (
    <tr>
      <th scope="row">
        <Link
          className="event"
          to={nextStepPath(proposal, 'reviewer')}
          onClick={onOpen}
        >
          <DateTile date={proposal.date} />
          <span className="event-text">
            <b>{proposal.org}</b>
            <span className="muted">{proposal.name}</span>
          </span>
        </Link>
      </th>
      <td>
        <StatusTag proposal={proposal} role="reviewer" />
      </td>
      {isMock && <td>{renderScore(proposal.analysis)}</td>}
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
      <td>
        <span className="small-only">Submitted </span>
        {dayTime(proposal.submittedAt)}
      </td>
    </tr>
  );
}

/* What the reader chose last. Links to the queue bring it back, a shared address and Back stay as they are */
let last = { mine: false, sort: 'waiting' };

/* All filters and the order live in the address, so a view can be shared and Back returns to it.
   scores: [value, name] of the bands to filter by */
export function ProposalQueue({ session, scores, renderScore }) {
  const [params, setParams] = useSearchParams();
  const byLink = useNavigationType() !== 'POP';
  const query = useProposals(session);
  const view = readQueue(params);
  const { mine, sort } = view;
  const forgotten =
    byLink &&
    !params.has('mine') &&
    !params.has('sort') &&
    (last.mine !== mine || last.sort !== sort);
  useEffect(() => {
    if (forgotten)
      setParams(queueSearch({ ...view, ...last }).slice(1), {
        replace: true,
        preventScrollReset: true,
      });
  });
  if (!query.data)
    return <ReadState page="list" query={query} label="Loading proposals" />;
  const { inView, shown } = queueRows(query.data, view, session.accountId);
  /* Another filter or order starts at the first page */
  const search = (change) => queueSearch({ ...view, page: 1, ...change });
  const change = (next) => {
    const all = { ...view, ...next };
    last = { mine: all.mine, sort: all.sort };
    setParams(search(next).slice(1), {
      replace: true,
      preventScrollReset: true,
    });
  };
  const filters = ['', ...QUEUE_STAGES];
  const reviewers = [
    ...new Map(
      query.data
        .filter((p) => p.reviewer)
        .map(({ reviewer }) => [reviewer.id, reviewer.name]),
    ),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const total = query.data.length;
  return (
    <>
      <div className="head">
        <div>
          <h1>Proposals</h1>
          <p role="status">
            {shown.length < total && `${shown.length} of `}
            {many(total, 'proposal')}
          </p>
        </div>
        <div className="specs">
          <Button
            icon={view.mine ? 'check' : 'user-round'}
            aria-pressed={view.mine}
            onClick={() => change({ mine: !view.mine, reviewer: '' })}
          >
            Only mine
          </Button>
          <div className="pick-one">
            <Select
              id="sort"
              label="Order"
              value={view.sort}
              onChange={(sort) => change({ sort })}
              options={Object.entries(SORTS).map(([key, [name]]) => [
                key,
                name,
              ])}
            />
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
      <QueueFilters
        view={view}
        scores={isMock ? scores : undefined}
        reviewers={reviewers}
        onChange={change}
      />
      <ProposalTable
        card
        title="Proposals"
        caption={`${
          view.stages.map((stage) => STAGES[stage].reviewer[0]).join(' and ') ||
          'All proposals'
        }, ${SORTS[sort][0].toLowerCase()} first`}
        columns={columns}
        view={view}
        shown={shown}
        inView={inView.length}
        total={total}
        search={search}
        onSort={(order) => {
          last = { mine, sort: order };
        }}
        onAllStages={() => change({ stages: [] })}
        onClear={() => change(NO_FILTERS)}
        renderRow={(proposal, here) => (
          <QueueRow
            key={proposal.id}
            proposal={proposal}
            renderScore={renderScore}
            onOpen={() => openedFrom(proposal.id, here)}
          />
        )}
      />
    </>
  );
}
