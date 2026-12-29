import { Navigate, useSearchParams } from 'react-router';
import { ButtonLink, Icon } from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { paths, usd, usePageTitle } from '@/shared/lib/index.js';
import { Account, People } from '@/features/identity/index.js';
import { BANDS, CRITERIA } from '@/features/analysis/index.js';
import { CASH_TIERS, cashLimitFor } from '@/features/offers/index.js';
import { StageTag } from '@/features/proposals/index.js';
import { useSession } from '../session.js';

export function AccountScreen() {
  usePageTitle('Account');
  const session = useSession();
  return <Account key={session.accountId} session={session} />;
}

export function PeopleScreen() {
  usePageTitle('People');
  const [params] = useSearchParams();
  const session = useSession();
  if (!isMock && !session.permissions?.includes('people:manage'))
    return <Navigate to={paths.reviewer.home} replace />;
  return <People session={session} role={params.get('role') ?? ''} />;
}

const Tips = ({ items }) => (
  <ul className="tips">
    {items.map((text) => (
      <li key={text}>
        <Icon name="check" />
        {text}
      </li>
    ))}
  </ul>
);

const STEPS = [
  [
    'send',
    'You send a proposal',
    'Your contact details and one PDF. You can stop and continue later',
  ],
  [
    'eye',
    'Grab reviews it',
    isMock
      ? 'A reviewer reads it, and may ask you a few questions'
      : 'A reviewer reads it',
  ],
  [
    'ticket',
    'You get an offer',
    'Cash, promo codes for your guests, promotion in the Grab app, or a mix',
  ],
  [
    'circle-check',
    'You decide',
    'Accept it, ask for changes or decline. The partnership starts when you accept',
  ],
];
const STRONG = [
  'Say how many guests you expect, and who they are',
  'Say what Grab gets: logo, booth, posts, promo codes',
  'Ask for a clear amount of cash, and say what it pays for',
  'Send it at least 8 weeks before the event',
  'Add results of earlier events, such as guests and posts',
];
const WORDS = [
  ['new', 'Grab reads your proposal'],
  ['asked', 'Grab has questions. The review waits for your answers'],
  ['offer', 'Grab made you an offer. It waits for your answer'],
  ['changes', 'You asked for other terms. Grab prepares a new offer'],
  ['accepted', 'You accepted the offer. The partnership is on'],
  ['declined', 'One side said no. The proposal is closed'],
].filter(([stage]) => isMock || stage !== 'asked');

export function HowItWorksScreen() {
  usePageTitle('How it works');
  return (
    <>
      <div className="head">
        <h1>How it works</h1>
        <ButtonLink kind="main" icon="plus" to={paths.organizer.newProposal}>
          New proposal
        </ButtonLink>
      </div>
      <div className="work">
        <section className="card wide">
          <h2>From proposal to partnership</h2>
          <ol className="duties how">
            {STEPS.map(([icon, title, text]) => (
              <li key={title}>
                <span className="round">
                  <Icon name={icon} />
                </span>
                <span>
                  <b>{title}</b>
                  <span className="muted">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
        <section className="card slim">
          <h2>What makes a strong proposal</h2>
          <Tips items={STRONG} />
        </section>
        <section className="card full">
          <h2>What the words mean</h2>
          <dl className="words-list">
            {WORDS.map(([stage, text]) => (
              <div key={stage}>
                <dt>
                  <StageTag stage={stage} role="organizer" />
                </dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}

/* The bands say how good a score is, the tiers how much cash it allows. Both come from their own feature */
const LEVELS = BANDS.map(([name, from], i) => {
  const to = (BANDS[i + 1]?.[1] ?? 101) - 1;
  const step = CASH_TIERS.find(([at]) => at > from && at <= to)?.[0];
  const low = cashLimitFor(from);
  const high = step && cashLimitFor(step);
  const cash = !step
    ? low
      ? `Up to ${usd(low)}`
      : 'None'
    : `Up to ${usd(high)} from ${step}, ${low ? `up to ${usd(low)}` : 'none'} below`;
  return { name, range: `${from} to ${to}`, cash, width: to - from + 1 };
});
const QUESTIONS = [
  'Do the guests match the people who use Grab?',
  'How many guests need a ride or a delivery?',
  'Can we count what the event brings?',
  'Where and how often do guests see Grab?',
];
const ABOUT_AI = [
  'It suggests, you decide',
  'Every claim shows its quote and page',
  'Without evidence there is no score',
  'New answers or a new PDF need a new analysis',
  'Organizers never see scores or notes',
];

export function HelpScreen() {
  usePageTitle('Help');
  return (
    <>
      <div className="head">
        <h1>Help</h1>
      </div>
      <div className="work short">
        <section className="card wide">
          <h2>What the score means</h2>
          <div className="split scale" aria-hidden="true">
            {LEVELS.map(({ name, width }) => (
              <span key={name} data-score-band={name} style={{ '--v': width }}>
                {name}
              </span>
            ))}
          </div>
          <table className="table plain">
            <thead>
              <tr>
                <th scope="col">Score</th>
                <th scope="col">Name</th>
                <th scope="col">Cash you may offer</th>
              </tr>
            </thead>
            <tbody>
              {LEVELS.toReversed().map(({ name, range, cash }) => (
                <tr key={name}>
                  <th scope="row">{range}</th>
                  <td>
                    <span className="who">
                      <i
                        className="key"
                        data-score-band={name}
                        aria-hidden="true"
                      />
                      {name}
                    </span>
                  </td>
                  <td>{cash}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="foot">
            Above the limit, or when the event budget can reach $50,000,
            leadership approves the offer first
          </p>
        </section>
        <section className="card slim">
          <h2>How the AI helps you</h2>
          <Tips items={ABOUT_AI} />
        </section>
        <section className="card full">
          <h2>What the score counts</h2>
          <dl className="words-list four">
            {CRITERIA.map(([name, max], i) => (
              <div key={name}>
                <dt>
                  <b>{name}</b>
                  <span className="muted">{max} points</span>
                </dt>
                <dd>{QUESTIONS[i]}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
