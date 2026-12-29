import {
  ActionError,
  Avatar,
  Button,
  ButtonLink,
  Icon,
  IconList,
  Lines,
  Stages,
  Steps,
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
import { GIFT_ICONS, lastEvent, wishes } from '../model.js';
import { progressOf, reviewHistoryOf, reviewStepOf } from '../nextStep.js';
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

function detailsOf(proposal) {
  const { contact } = proposal;
  const received = [
    ['Received', day(proposal.submittedAt)],
    ['Reference', proposal.ref],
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
    ...received,
  ];
}

/* Live has no analysis. Its place shows where the proposal is, as on the page of the organizer */
function ReviewStatus({ proposal }) {
  const { icon, title, text, state, note } = reviewStepOf(proposal);
  return (
    <WideTicket
      stub={
        <div>
          <span className="corner">
            <Icon name={icon} />
          </span>
          <p className="big-name">{state}</p>
          <p className="muted">{note}</p>
        </div>
      }
    >
      <h2 className="lead">{title}</h2>
      <p className="say">{text}</p>
      <Stages items={progressOf(proposal, 'reviewer')} />
    </WideTicket>
  );
}

function History({ proposal }) {
  /* The request for changes, or the reason of a decline */
  const said =
    ['changes', 'declined'].includes(proposal.stage) &&
    lastEvent(proposal, proposal.stage).text;
  return (
    <section className="card">
      <h2>History</h2>
      <Steps items={reviewHistoryOf(proposal)} />
      {said && (
        <p className="foot">
          <Lines text={said} />
        </p>
      )}
    </section>
  );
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
  const { analysis, contact, documentOnly } = proposal;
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
  const file = renderFile(proposal.currentDocument);
  const printReport = (
    <Button icon="printer" onClick={() => print()}>
      Print report
    </Button>
  );
  const reviewer = (
    <div>
      <dt>Reviewer</dt>
      <dd>
        <span className="who">
          <Avatar
            name={proposal.reviewer?.name}
            light={!proposal.reviewer}
            size="small"
          />
          {proposal.reviewer?.name ?? 'Not assigned'}
        </span>
      </dd>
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
  );
  return (
    <>
      <ProposalHeader proposal={proposal} role="reviewer" tab="" />
      {isMock ? (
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
      ) : (
        <ReviewStatus proposal={proposal} />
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
      {documentOnly ? (
        <div className="pair">
          <History proposal={proposal} />
          <section className="card your-proposal">
            <div className="card-head">
              <h2>
                Details <span className="muted">{proposal.ref}</span>
              </h2>
              {printReport}
            </div>
            {file}
            <dl className="contacts">
              <div>
                <dt>Contact person</dt>
                <dd>
                  <dl className="contact-person">
                    {[
                      ['Name', contact.name],
                      ['Email', contact.email],
                      ['Phone', contact.phone],
                    ].map(([name, value]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{value || 'Not given'}</dd>
                      </div>
                    ))}
                  </dl>
                </dd>
              </div>
              {reviewer}
            </dl>
            <ActionError error={command.error} />
          </section>
        </div>
      ) : (
        <section className="card">
          <div className="card-head">
            <h2>Details</h2>
            {printReport}
          </div>
          <div className="details-file">{file}</div>
          <dl className="details">
            {detailsOf(proposal).map(([name, value, source]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
                {source && <dd className="muted">{source}</dd>}
              </div>
            ))}
            {reviewer}
          </dl>
          <ActionError error={command.error} />
        </section>
      )}
      {children}
    </>
  );
}
