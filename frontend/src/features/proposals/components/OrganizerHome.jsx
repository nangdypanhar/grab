import { Link } from 'react-router';
import { ButtonLink, Icon, ReadState, Tag, Tear } from '@/shared/ui/index.js';
import { day, paths, today } from '@/shared/lib/index.js';
import { isYourTurn, nameFromFile, nextStepPath, statusOf } from '../model.js';
import { useDraft, useProposals } from '../hooks/useProposals.js';
import { DateTile, StatusTag } from './CaseBits.jsx';

/* Your turn first, then what Grab has, then what is finished */
const ORDER = [
  'offer',
  'asked',
  'changes',
  'replied',
  'new',
  'accepted',
  'declined',
];
const { newProposal } = paths.organizer;

const Row = ({ to, date, name, note, status }) => (
  <li>
    <Link className="event" to={to}>
      <DateTile date={date} />
      <span className="event-text">
        <b>{name}</b>
        <span className="muted">{note}</span>
      </span>
      {status}
    </Link>
  </li>
);

export function OrganizerHome({ session }) {
  const query = useProposals(session);
  const draft = useDraft(session).data;
  if (!query.data) return <ReadState query={query} />;
  const all = query.data.toSorted(
    (a, b) =>
      ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage) ||
      a.date.localeCompare(b.date),
  );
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
        <section className="card wide ticket todo">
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
        </section>
        <section className="card slim stat">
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
        </section>
        <section className="card slim stat">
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
        </section>
        <section className="card full">
          <h2>All proposals</h2>
          <ul className="events list">
            {draft && (
              <Row
                to={newProposal}
                date=""
                name={
                  draft.document
                    ? nameFromFile(draft.document.name)
                    : 'New proposal'
                }
                note="Not sent yet"
                status={<Tag icon="file-pen">Draft</Tag>}
              />
            )}
            {all.map((p) => (
              <Row
                key={p.id}
                to={nextStepPath(p, 'organizer')}
                date={p.date}
                name={p.name}
                note={`Last update ${day(p.updatedAt)}`}
                status={<StatusTag proposal={p} role="organizer" />}
              />
            ))}
          </ul>
          {!all.length && !draft && (
            <p className="muted none">You have not sent a proposal yet</p>
          )}
        </section>
      </div>
    </>
  );
}
