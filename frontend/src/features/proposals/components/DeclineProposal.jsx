import { useState } from 'react';
import {
  ActionError,
  Button,
  ButtonLink,
  Card,
  Checkbox,
  ChoiceGroup,
  EmptyCard,
  Field,
  Form,
  Lines,
  Tag,
  WideTicket,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { day, focusResult, paths, stageQuery } from '@/shared/lib/index.js';
import { lastEvent, mayCommit } from '../model.js';
import { useCaseCommand } from '../hooks/useProposals.js';
import { ProposalHeader } from './CaseBits.jsx';

const COMMON = [
  'The requested cash is more than we can give',
  'There is too little time to prepare',
  'Another Grab campaign runs in the same week',
  'Our budget for this period is used',
];

function Declined({ proposal }) {
  const { by, text, at } = lastEvent(proposal, 'declined');
  const who = proposal.contact.name;
  return (
    <WideTicket
      label="Result"
      stub={
        <div>
          <p className="muted">{day(at)}</p>
          <ButtonLink
            kind="white"
            to={paths.reviewer.queue + stageQuery('new')}
          >
            Next to review
          </ButtonLink>
          <ButtonLink kind="ghost" to={paths.reviewer.proposal(proposal.id)}>
            Open the summary
          </ButtonLink>
        </div>
      }
    >
      <h2 className="lead" tabIndex={-1} data-result>
        Proposal declined
      </h2>
      <p className="say">
        {by === 'reviewer'
          ? `${who} has your message`
          : `${who} declined the offer`}
      </p>
      {text && (
        <p>
          <Lines text={text} />
        </p>
      )}
    </WideTicket>
  );
}

/* weak: reasons that follow from the analysis. cashTooHigh: they ask for more than the score allows.
   Both are chosen from the start and marked */
export function DeclineProposal({ proposal, session, weak, cashTooHigh }) {
  const command = useCaseCommand(session, proposal.id);
  const who = proposal.contact.name;
  const reasons = [
    ...weak.map((reason) => [reason, true]),
    ...COMMON.map((reason, i) => [reason, i === 0 && cashTooHigh]),
  ];
  const [chosen, setChosen] = useState(() =>
    reasons.filter(([, hint]) => hint).map(([reason]) => reason),
  );
  const [text, setText] = useState(
    `Thank you for sending us ${proposal.name}. We read your proposal with care, and we cannot support this event. We would be glad to hear about your next one.`,
  );
  const header = (
    <ProposalHeader proposal={proposal} role="reviewer" tab={null} />
  );
  if (proposal.stage === 'declined')
    return (
      <>
        {header}
        <Declined proposal={proposal} />
      </>
    );
  if (!mayCommit('reviewer', 'declined', proposal.stage)) {
    return (
      <>
        {header}
        <EmptyCard
          title="This proposal cannot be declined now"
          action={
            <ButtonLink
              kind="main"
              to={paths.reviewer.proposal(proposal.id, 'offer')}
            >
              Open the offer
            </ButtonLink>
          }
        >
          {proposal.stage === 'offer'
            ? `${who} is reading your offer`
            : `${who} has accepted your offer`}
        </EmptyCard>
      </>
    );
  }
  const picked = reasons
    .map(([reason]) => reason)
    .filter((reason) => chosen.includes(reason));
  const decline = () =>
    !command.isPending &&
    command.mutate(
      { type: 'declined', data: { reasons: picked, text } },
      { onSuccess: focusResult },
    );
  const toggle = ({ target }) =>
    setChosen(
      target.checked
        ? [...chosen, target.value]
        : chosen.filter((reason) => reason !== target.value),
    );
  return (
    <>
      {header}
      <div className="work short">
        <Card as={Form} className="wide" onSubmit={decline}>
          <h2 className="big-name">Decline this proposal</h2>
          <ChoiceGroup
            id="why"
            legend="Reasons"
            error="Choose at least one reason"
          >
            <div className="checks one">
              {reasons.map(([reason, hint]) => (
                <Checkbox
                  key={reason}
                  name="why"
                  value={reason}
                  checked={chosen.includes(reason)}
                  onChange={toggle}
                >
                  {reason}
                  {hint && (
                    <>
                      {' '}
                      <Tag>AI suggestion</Tag>
                    </>
                  )}
                </Checkbox>
              ))}
            </div>
          </ChoiceGroup>
          <Field
            id="text"
            label={`Message to ${who}`}
            rows={4}
            value={text}
            onChange={(event) => setText(event.target.value)}
            error="Write a message"
          />
          <ActionError error={command.error} />
          <div className="actions">
            <ButtonLink to={paths.reviewer.proposal(proposal.id)}>
              Go back
            </ButtonLink>
            <Button kind="danger" type="submit" disabled={command.isPending}>
              Decline and notify
            </Button>
          </div>
        </Card>
        <Card className="slim beside">
          <h2>What {who} gets</h2>
          <div className="preview">
            <p className="big-name">{proposal.name}</p>
            <p>
              <Tag kind="no" icon="circle-x">
                Declined
              </Tag>
            </p>
            {/* Live, the reasons stay inside Grab. The organizer reads the message */}
            {isMock && (
              <ul className="bullets">
                {picked.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
            <p>
              <Lines text={text} />
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
