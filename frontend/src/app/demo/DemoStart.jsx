import { useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  ActionError,
  Button,
  Icon,
  WideTicket,
  useToast,
} from '@/shared/ui/index.js';
import {
  clearStores,
  fileDb,
  paths,
  usePageTitle,
} from '@/shared/lib/index.js';
import { useDemoSignIn } from '@/features/identity/index.js';
import { useTrail } from '@/features/proposals/index.js';
import organizerHome from './organizer-home.png';
import reviewerHome from './reviewer-home.png';

const CASE = 'riverside-music-weekend';
/* One proposal, from both sides: [role, what to do, where, the entry that shows it is done] */
const TRIP = [
  ['organizer', 'Answer the questions from Grab', 'discussion', 'replied'],
  ['reviewer', 'Run the AI analysis again', 'analysis', 'analysis'],
  ['reviewer', 'Check the offer and send it', 'offer', 'offer'],
  ['organizer', 'Accept the offer', 'offer', 'accepted'],
  ['reviewer', 'See the partnership and its tasks', 'offer', 'task'],
];
const NAMES = { organizer: 'Organizer', reviewer: 'Reviewer' };
const isDone = (trail, type) =>
  trail.lastIndexOf(type) >
    (type === 'analysis' ? trail.indexOf('replied') : -1) &&
  (type !== 'analysis' || trail.includes('replied'));

function RoundTrip({ enter }) {
  const trail = useTrail(CASE).data ?? [];
  const steps = TRIP.map(([role, text, tab, type]) => ({
    role,
    text,
    to: paths[role].proposal(CASE, tab),
    done: isDone(trail, type),
  }));
  const at = steps.findIndex((step) => !step.done);
  const next = steps[at] ?? steps.at(-1);
  const over = at < 0;
  return (
    <WideTicket
      label="Round trip"
      stub={
        <div>
          {!over && (
            <p className="muted">
              Step {at + 1} of {steps.length}
            </p>
          )}
          <Button
            kind="white"
            after="arrow-right"
            onClick={() => enter(next.role, next.to)}
          >
            {over ? 'Open the partnership' : `Go to step ${at + 1}`}
          </Button>
        </div>
      }
    >
      <p className="lead">{over ? 'The round trip is done' : next.text}</p>
      <p className="say">
        Riverside Music Weekend{!over && `, as the ${next.role}`}
      </p>
      <ol className="stages">
        {steps.map(({ role, text, to, done }, i) => (
          <li
            key={text}
            className={done ? 'done' : i === at ? 'mine' : ''}
            aria-current={i === at ? 'step' : undefined}
          >
            <button
              type="button"
              className="stage-link"
              onClick={() => enter(role, to)}
            >
              {text}
            </button>
            <span className="muted">{NAMES[role]}</span>
          </li>
        ))}
      </ol>
    </WideTicket>
  );
}

/* The entry of the demo. It signs in as a sample person, the product starts at the sign-in page */
export function DemoStart() {
  usePageTitle('Demo');
  const client = useQueryClient();
  const navigate = useNavigate();
  const say = useToast();
  const signIn = useDemoSignIn();
  const enter = (role, to = paths[role].home) =>
    signIn.mutate(role, {
      onSuccess: () => navigate(to, { viewTransition: true }),
    });
  const reset = async () => {
    clearStores();
    await fileDb.clear().catch(() => {});
    client.clear();
    await client.invalidateQueries();
    say('Everything is back to the start');
  };
  const sides = [
    ['organizer', 'Sari Vong, SE Asia Events Co.', organizerHome],
    ['reviewer', 'Dara K., Grab', reviewerHome],
  ];
  return (
    <main id="main" className="start">
      <img src="/logo.svg" alt="Grab Partnership" width="200" height="29" />
      <h1>Choose a side</h1>
      <p>
        What you do on one side shows up on the other. All names, numbers and
        sample PDFs are made up, and everything stays in this browser
      </p>
      <ActionError error={signIn.error} />
      <ul>
        {sides.map(([role, who, picture]) => (
          <li key={role}>
            <button type="button" onClick={() => enter(role)}>
              <img src={picture} alt="" width="1440" height="1080" />
              <span className="side-name">
                <span>
                  <b className="big-name">{NAMES[role]}</b>
                  <span className="muted">{who}</span>
                </span>
                <Icon name="arrow-right" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <h2 className="big-name">Or follow one proposal through both sides</h2>
      <RoundTrip enter={enter} />
      <p className="start-links">
        <Button
          icon="file-plus"
          onClick={() =>
            enter('organizer', `${paths.organizer.newProposal}?sample=1`)
          }
        >
          Send a new proposal, with a sample PDF
        </Button>
        <Button icon="refresh-cw" onClick={reset}>
          Start over
        </Button>
      </p>
    </main>
  );
}
