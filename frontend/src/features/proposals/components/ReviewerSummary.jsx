import {
  ActionError,
  Button,
  ButtonLink,
  IconList,
  WideTicket,
  useToast,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import {
  capitalize,
  day,
  daysBetween,
  num,
  paths,
  today,
  usd,
} from '@/shared/lib/index.js';
import { GIFT_ICONS, wishes } from '../model.js';
import { useCaseCommand } from '../hooks/useProposals.js';
import { ProposalHeader } from './CaseBits.jsx';

/* A sample proposal has its facts on fixed pages of the sample PDF. The pages of a real one are not known */
const PAGE = { crowd: 2, gives: 3, wishes: 4, budget: 4 };
const fromPdf = ({ currentDocument }, page) =>
  currentDocument.sample ? `From the PDF, page\u00a0${page}` : 'From the PDF';

const Big = ({ name, value }) => (
  <div>
    <dt>{name}</dt>
    <dd className={/\d/.test(value) ? undefined : 'word'}>{value}</dd>
  </div>
);

function detailsOf(proposal, renderFile) {
  const { contact, currentDocument: pdf } = proposal;
  const file = ['PDF', renderFile(pdf), `Version ${pdf.version}`];
  const received = ['Received', day(proposal.submittedAt), proposal.ref];
  if (proposal.documentOnly)
    return [
      file,
      ['Contact', contact.name],
      ['Email', contact.email],
      ['Phone', contact.phone],
      received,
    ];
  return [
    ['Date', day(proposal.date), 'From the form'],
    ['Place', proposal.place, 'From the form'],
    [
      'Audience',
      proposal.crowd ? capitalize(proposal.crowd) : 'Not given',
      proposal.crowd && fromPdf(proposal, PAGE.crowd),
    ],
    [
      'Event budget',
      proposal.budget || 'Not given',
      proposal.budget && fromPdf(proposal, PAGE.budget),
    ],
    ['Contact', `${contact.name}, ${contact.phone}`, 'From their account'],
    file,
    received,
  ];
}

/* verdict: the recommendation in words, or null. scoreText: see ReviewerHome */
export function ReviewerSummary({
  proposal,
  session,
  verdict,
  scoreText,
  renderFile,
  children,
}) {
  const say = useToast();
  const command = useCaseCommand(session, proposal.id);
  const { analysis, documentOnly } = proposal;
  const days = proposal.date ? daysBetween(today(), proposal.date) : 0;
  const cash = proposal.cash
    ? usd(proposal.cash)
    : proposal.asks.some(([, text]) => /cash/i.test(text))
      ? 'No amount'
      : 'None';
  const asked = wishes(proposal);
  const wishPage = proposal.gives.length ? PAGE.wishes : 2;
  const [stubTitle, stubText] = analysis.stale
    ? ['New answers arrived', 'Run the analysis again']
    : verdict
      ? ['The AI suggests', verdict]
      : analysis.score != null
        ? ['AI score', scoreText(analysis)]
        : analysis.status === 'pending'
          ? ['Not analyzed yet', 'Read the PDF first']
          : ['Not enough information', 'Ask the organizer first'];
  return (
    <>
      <ProposalHeader proposal={proposal} role="reviewer" tab="" />
      {/* Live has no analysis, and a new submission has no facts beside the details below */}
      {isMock && (
        <WideTicket
          label="At a glance"
          stub={
            <div>
              <h2>{stubTitle}</h2>
              <p className="big-name">{stubText}</p>
              <ButtonLink
                kind="white"
                after="arrow-right"
                to={paths.reviewer.proposal(proposal.id, 'analysis')}
              >
                Open AI analysis
              </ButtonLink>
            </div>
          }
        >
          <h2>At a glance</h2>
          <dl className="facts big">
            {!documentOnly && (
              <>
                <Big
                  name="Attendees"
                  value={proposal.people ? num(proposal.people) : 'Not given'}
                />
                <Big name="Cash they ask for" value={cash} />
                <Big
                  name={days < 0 ? 'Days since the event' : 'Days to the event'}
                  value={String(Math.abs(days))}
                />
              </>
            )}
            <Big
              name="AI score"
              value={
                analysis.score == null
                  ? scoreText(analysis)
                  : String(analysis.score)
              }
            />
          </dl>
        </WideTicket>
      )}
      {!documentOnly && (
        <div className="pair">
          <section className="card">
            <div className="card-head">
              <h2>What they offer Grab</h2>
              {proposal.gives.length > 0 && (
                <span className="muted">{fromPdf(proposal, PAGE.gives)}</span>
              )}
            </div>
            <IconList
              items={proposal.gives.map(([key, text]) => [
                GIFT_ICONS[key],
                text,
              ])}
              empty="Not given in the proposal"
            />
          </section>
          <section className="card">
            <div className="card-head">
              <h2>What they ask from Grab</h2>
              <span className="muted">{fromPdf(proposal, wishPage)}</span>
            </div>
            <IconList
              items={asked.map(([key, text]) => [GIFT_ICONS[key], text])}
              empty="Not given in the proposal"
            />
          </section>
        </div>
      )}
      <section className="card">
        <div className="card-head">
          <h2>Details</h2>
          <Button kind="quiet" icon="printer" onClick={() => print()}>
            Print report
          </Button>
        </div>
        <dl className="details">
          {detailsOf(proposal, renderFile).map(([name, value, source]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
              {source && <dd className="muted">{source}</dd>}
            </div>
          ))}
          <div>
            <dt>Reviewer</dt>
            <dd>{proposal.reviewer?.name ?? 'Not assigned'}</dd>
            {proposal.reviewer?.id !== session.accountId && (
              <dd>
                <button
                  className="link"
                  type="button"
                  disabled={command.isPending}
                  onClick={() =>
                    command.mutate(
                      { type: 'assign' },
                      { onSuccess: () => say('The proposal is yours now') },
                    )
                  }
                >
                  Assign to me
                </button>
              </dd>
            )}
          </div>
        </dl>
        <ActionError error={command.error} />
      </section>
      {children}
    </>
  );
}
