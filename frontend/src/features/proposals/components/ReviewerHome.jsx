import { Link } from 'react-router';
import {
  ButtonLink,
  Card,
  EmptyState,
  Icon,
  ReadState,
  Track,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import {
  addDays,
  day,
  daysBetween,
  many,
  num,
  paths,
  stageQuery,
  sum,
  today,
} from '@/shared/lib/index.js';
import { STAGES, nextStepPath, waitingFor } from '../model.js';
import { useProposals } from '../hooks/useProposals.js';
import { DateTile } from './CaseBits.jsx';

/* The way of a proposal from left to right, with the stages that each step holds */
const STEPS = [
  ['To review', ['new']],
  ['In discussion', ['replied', 'asked']],
  ['Offer', ['changes', 'offer']],
  ['Finished', ['accepted', 'declined']],
].filter(([name]) => isMock || name !== 'In discussion');

function Stat({ icon, name, value, part, whole, priority, children }) {
  return (
    <Card className={`stat${priority ? ' stat-priority' : ''}`}>
      <h2 className="stat-label">
        <Icon name={icon} />
        {name}
      </h2>
      <p className="num">{value}</p>
      <div className="stat-footer">
        <Track value={part} max={whole} />
        <p className="stat-note">{children}</p>
      </div>
    </Card>
  );
}

function Flow({ byStage }) {
  return (
    <ol className="flow">
      {STEPS.map(([name, stages]) => (
        <li key={name}>
          <Link
            className="flow-step"
            to={paths.reviewer.queue + stageQuery(...stages)}
          >
            <span>{name}</span>
            <b className="num">
              {sum(stages.map((stage) => byStage(stage).length))}
            </b>
          </Link>
          {stages.length > 1 && (
            <ul>
              {stages.map((stage) => (
                <li key={stage}>
                  <Link to={paths.reviewer.queue + stageQuery(stage)}>
                    {STAGES[stage].reviewer[0]}
                    <b>{byStage(stage).length}</b>
                    <Icon name="chevron-right" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

/* The first thing to do on this page */
function NextToReview({ waiting, scoreText }) {
  const [first, ...more] = waiting;
  if (!first)
    return (
      <Card className="third">
        <EmptyState icon="circle-check" title="You are all caught up">
          New proposals to review show here
        </EmptyState>
      </Card>
    );
  const facts = [
    ['Waiting', waitingFor(first.submittedAt)],
    ...(isMock
      ? [
          ['AI score', scoreText(first.analysis)],
          ['Attendees', first.people ? num(first.people) : 'Not given'],
        ]
      : [['Sent', day(first.submittedAt)]]),
  ];
  return (
    <Card className="third up-next p-0">
      <div className="up-next-main">
        <div className="up-next-head">
          <span className="up-next-icon">
            <Icon name="inbox" />
          </span>
          <div>
            <h2>Next to review</h2>
            {more.length > 0 && <p className="muted">Waiting the longest</p>}
          </div>
        </div>
        <div>
          <p className="up-next-name" title={first.name}>
            {first.name}
          </p>
          <p className="up-next-org">{first.org}</p>
        </div>
        <dl className="up-next-facts">
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <ButtonLink
          kind="main"
          after="arrow-right"
          to={nextStepPath(first, 'reviewer')}
        >
          Start review
        </ButtonLink>
      </div>
      {more.length > 0 && (
        <ul className="lines">
          {more.slice(0, 2).map((p) => (
            <li key={p.id}>
              <Link to={nextStepPath(p, 'reviewer')}>
                <b>{p.name}</b>
                <span>{waitingFor(p.submittedAt)}</span>
                <Icon name="chevron-right" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* scoreText turns the state of an analysis into words. The score bands belong to the analysis */
export function ReviewerHome({ session, scoreText }) {
  const query = useProposals(session);
  if (!query.data)
    return (
      <ReadState page="home" query={query} label="Loading your dashboard" />
    );
  const all = query.data;
  const now = today();
  const byStage = (stage) => all.filter((p) => p.stage === stage);
  const waiting = byStage('new').sort((a, b) =>
    a.submittedAt.localeCompare(b.submittedAt),
  );
  const late = waiting.filter((p) => daysBetween(p.submittedAt) > 3).length;
  const monday = addDays(now, -((new Date(now).getUTCDay() + 6) % 7));
  const received = all.filter((p) => p.submittedAt >= monday).length;
  const yes = byStage('accepted').length;
  const no = byStage('declined').length;
  const decided = yes + no;
  const events = all
    .filter((p) => p.date >= now && p.stage !== 'declined')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  return (
    <>
      <div className="head">
        <div>
          <h1>Overview</h1>
          <p>
            <time dateTime={now}>{day(now)}</time>
          </p>
        </div>
        <ButtonLink icon="files" to={paths.reviewer.queue}>
          All proposals
        </ButtonLink>
      </div>
      <div className="stats">
        <Stat
          priority
          icon="inbox"
          name="To review"
          value={num(waiting.length)}
          part={late}
          whole={waiting.length}
        >
          <b>{num(late)}</b> waiting over 3 days
        </Stat>
        <Stat
          icon="files"
          name="Total proposals"
          value={num(all.length)}
          part={received}
          whole={all.length}
        >
          <b>{num(received)}</b> received this week
        </Stat>
        <Stat
          icon="circle-check"
          name="Acceptance rate"
          value={decided ? `${Math.round((yes / decided) * 100)}%` : '—'}
          part={yes}
          whole={decided}
        >
          {decided ? (
            <>
              <b>{num(yes)}</b> accepted, <b>{num(no)}</b> declined
            </>
          ) : (
            'No decisions yet'
          )}
        </Stat>
      </div>
      <div className="work short">
        <Card className="two-thirds">
          <h2>Proposals by stage</h2>
          <Flow byStage={byStage} />
        </Card>
        <NextToReview waiting={waiting} scoreText={scoreText} />
        {/* Live proposals carry no event date yet, so there is nothing to list */}
        <Card className="across" hidden={!isMock && !events.length}>
          <h2>Upcoming events</h2>
          <ul className="events">
            {events.map((p) => (
              <li key={p.id}>
                <Link className="event" to={nextStepPath(p, 'reviewer')}>
                  <DateTile date={p.date} />
                  <span className="event-text">
                    <b>{p.name}</b>
                    <span className="muted">
                      {daysBetween(now, p.date)
                        ? `In ${many(daysBetween(now, p.date), 'day')}`
                        : 'Today'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
