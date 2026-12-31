import { Link, useSearchParams } from 'react-router';
import {
  ButtonLink,
  Card,
  FilterLinks,
  Icon,
  ReadState,
  Tag,
  Tear,
  EmptyState,
} from '@/shared/ui/index.js';
import { day, dayTime, paths, today } from '@/shared/lib/index.js';
import {
  NO_FILTERS,
  OWN_SORTS,
  OWN_STAGES,
  isYourTurn,
  nameFromFile,
  nextStepPath,
  queueRows,
  queueSearch,
  readQueue,
  statusOf,
} from '../model.js';
import { openedFrom } from '../queueReturn.js';
import { useDraft, useProposals } from '../hooks/useProposals.js';
import { DateTile, StatusTag } from './CaseBits.jsx';
import { ProposalTable } from './ProposalTable.jsx';
import { QueueFilters } from './QueueFilters.jsx';

const { newProposal } = paths.organizer;
const COLUMNS = [
  ['Event', 'date', 'ascending'],
  ['Status', 'turn', 'ascending'],
  ['Last update', 'updated', 'descending'],
  ['Submitted at', 'submitted', 'descending'],
];

const Row = ({ to, date, name, note, status, sent, at, onOpen }) => (
  <tr>
    <th scope="row">
      <Link className="event" to={to} onClick={onOpen}>
        <DateTile date={date} />
        <span className="event-text">
          <b>{name}</b>
          <span className="muted">{note}</span>
        </span>
      </Link>
    </th>
    <td>{status}</td>
    <td>
      {at && <span className="small-only">Last update </span>}
      {at ? dayTime(at) : '–'}
    </td>
    <td>
      {sent && <span className="small-only">Submitted </span>}
      {sent ? dayTime(sent) : 'Not sent yet'}
    </td>
  </tr>
);

/* The filters live in the address, as in the queue of the reviewers */
function OwnProposals({ proposals, draft, session }) {
  const [params, setParams] = useSearchParams();
  const view = readQueue(params, OWN_SORTS);
  const { inView, shown } = queueRows(
    proposals,
    view,
    session.accountId,
    OWN_SORTS,
  );
  /* A draft has no status, date or reference to filter by */
  const isFiltered =
    view.stages.length > 0 ||
    Object.keys(NO_FILTERS).some((key) => key !== 'stages' && view[key]);
  const search = (next) =>
    queueSearch({ ...view, page: 1, ...next }, OWN_SORTS);
  const change = (next) =>
    setParams(search(next).slice(1), {
      replace: true,
      preventScrollReset: true,
    });
  return (
    <>
      {proposals.length > 0 && (
        <>
          <FilterLinks
            label="Status"
            stay
            items={[['All', []], ...OWN_STAGES].map(([name, stages]) => ({
              name,
              to: search({ stages }),
              count: stages.length
                ? inView.filter((p) => stages.includes(p.stage)).length
                : inView.length,
              current: stages.length
                ? stages.some((stage) => view.stages.includes(stage))
                : !view.stages.length,
            }))}
          />
          <QueueFilters view={view} hint="Event or contact" onChange={change} />
        </>
      )}
      <ProposalTable
        title="All proposals"
        caption={`All proposals, sorted by ${OWN_SORTS[view.sort][0].toLowerCase()}`}
        columns={COLUMNS}
        view={view}
        shown={shown}
        inView={inView.length}
        total={proposals.length}
        search={search}
        onAllStages={() => change({ stages: [] })}
        onClear={() => change(NO_FILTERS)}
        lead={
          draft &&
          !isFiltered && (
            <Row
              to={newProposal}
              date=""
              name={
                draft.document
                  ? nameFromFile(draft.document.name)
                  : 'New proposal'
              }
              note="Finish it and send it to Grab"
              status={<Tag icon="file-pen">Draft</Tag>}
            />
          )
        }
        renderRow={(p, here) => (
          <Row
            key={p.id}
            to={nextStepPath(p, 'organizer')}
            date={p.date}
            name={p.name}
            note={p.place || 'No place yet'}
            status={<StatusTag proposal={p} role="organizer" />}
            sent={p.submittedAt}
            at={p.updatedAt}
            onOpen={() => openedFrom(p.id, here)}
          />
        )}
      />
    </>
  );
}

export function OrganizerHome({ session }) {
  const query = useProposals(session);
  const draft = useDraft(session).data;
  if (!query.data)
    return (
      <ReadState page="home" query={query} label="Loading your proposals" />
    );
  const all = query.data.toSorted(OWN_SORTS.turn[1]);
  const todo = all.filter((p) => isYourTurn(p, 'organizer'));
  const withGrab = all.filter((p) =>
    ['changes', 'replied', 'new'].includes(p.stage),
  );
  const accepted = all.filter((p) => p.stage === 'accepted');
  const next = accepted
    .map((p) => p.date)
    .filter((date) => date >= today())
    .sort()[0];
  return (
    <>
      <div className="head">
        <div>
          <h1>My proposals</h1>
          <p>
            <time dateTime={today()}>{day(today())}</time>
          </p>
        </div>
        <ButtonLink kind="main" icon="plus" to={newProposal}>
          New proposal
        </ButtonLink>
      </div>
      <div className="work">
        <Card className="wide ticket todo">
          <div className="stub dark">
            <span className="corner">
              <Icon name="inbox" />
            </span>
            <h2>Needs your action</h2>
            <p className="num">{todo.length}</p>
          </div>
          <Tear />
          <ul>
            {todo.map((p, i) => (
              <li key={p.id}>
                <p>
                  <b>{p.name}</b>
                  <span className="muted">{statusOf(p, 'organizer')[0]}</span>
                </p>
                <ButtonLink
                  kind={i ? 'line' : 'main'}
                  after="arrow-right"
                  to={nextStepPath(p, 'organizer')}
                >
                  {p.stage === 'offer' ? 'Review offer' : 'Answer questions'}
                </ButtonLink>
              </li>
            ))}
            {!todo.length && (
              <li>
                <p>
                  <b>Nothing to do now</b>
                  <span className="muted">
                    You get a message when Grab answers
                  </span>
                </p>
                <ButtonLink kind="main" after="arrow-right" to={newProposal}>
                  New proposal
                </ButtonLink>
              </li>
            )}
          </ul>
        </Card>
        <Card className="slim stat">
          <h2 className="stat-label">
            <Icon name="hourglass" />
            With Grab
          </h2>
          <p className="num">{withGrab.length}</p>
          <p className="stat-note">
            {withGrab.length ? (
              <>
                Last update{' '}
                <b>
                  {day(
                    withGrab
                      .map((p) => p.updatedAt)
                      .sort()
                      .at(-1),
                  )}
                </b>
              </>
            ) : (
              'Nothing is under review'
            )}
          </p>
        </Card>
        <Card className="slim stat">
          <h2 className="stat-label">
            <Icon name="circle-check" />
            Accepted
          </h2>
          <p className="num">{accepted.length}</p>
          <p className="stat-note">
            {next ? (
              <>
                {accepted.length > 1 ? 'Next event' : 'Event'} on{' '}
                <b>{day(next)}</b>
              </>
            ) : (
              'No event ahead'
            )}
          </p>
        </Card>
        <Card className="full own">
          <h2>All proposals</h2>
          {(all.length > 0 || draft) && (
            <OwnProposals proposals={all} draft={draft} session={session} />
          )}
          {!all.length && !draft && (
            <EmptyState
              icon="file-plus"
              title="No proposals yet"
              level="h3"
              action={
                <ButtonLink kind="main" to={paths.organizer.newProposal}>
                  New proposal
                </ButtonLink>
              }
            >
              You have not sent a proposal yet
            </EmptyState>
          )}
        </Card>
      </div>
    </>
  );
}
