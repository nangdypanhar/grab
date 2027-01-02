import {
  ActionError,
  Avatar,
  Button,
  Card,
  Icon,
  Lines,
  Stages,
  Steps,
  useToast,
  WideTicket,
} from '@/shared/ui/index.js';
import { lastEvent } from '../model.js';
import { progressOf, reviewHistoryOf, reviewStepOf } from '../nextStep.js';
import { useCaseCommand } from '../hooks/useProposals.js';
import { ProposalHeader } from './CaseBits.jsx';

/* Where the proposal is, as on the page of the organizer */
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
    <Card>
      <h2>History</h2>
      <Steps items={reviewHistoryOf(proposal)} />
      {said && (
        <p className="foot">
          <Lines text={said} />
        </p>
      )}
    </Card>
  );
}

export function ReviewerSummary({ proposal, session, renderFile, children }) {
  const say = useToast();
  const command = useCaseCommand(session, proposal.id);
  const { contact } = proposal;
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
      <ReviewStatus proposal={proposal} />
      <div className="pair">
        <History proposal={proposal} />
        <Card className="your-proposal">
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
        </Card>
      </div>
      {children}
    </>
  );
}
