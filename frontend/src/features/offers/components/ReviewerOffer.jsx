import { useState } from 'react';
import {
  ActionError,
  ButtonLink,
  Card,
  DemoNote,
  EmptyCard,
  Lines,
  Notice,
  ReadState,
  Steps,
  StubNote,
  WideTicket,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { day, paths } from '@/shared/lib/index.js';
import { isWriting, olderOffer, sentOffer } from '../model.js';
import { useCatalog, useOfferDraft } from '../hooks/useOfferDraft.js';
import { OfferBuilder } from './OfferBuilder.jsx';
import { useLetter } from '../hooks/useLetter.jsx';
import { DutyList, OfferTerms } from './OfferBits.jsx';

const EMPTY = { parts: {}, duties: ['logo'], note: '' };

/* A new offer starts from the saved draft, the last offer, the AI suggestion or nothing */
function startOf({ mode, draft, proposal, suggested }) {
  if (draft) return [draft, 'Your draft was saved'];
  if (mode !== 'own') {
    if (proposal.offer) return [proposal.offer, 'Starts from the last offer'];
    if (suggested && !proposal.analysis?.stale)
      return [suggested, 'AI suggestion, you decide'];
  }
  return [EMPTY, 'Starts empty'];
}

/* The bar holds the send button of the form, so it comes together with the form */
function WriteOffer({
  proposal,
  session,
  mode,
  suggested,
  changesText,
  bar,
  ...rest
}) {
  const draft = useOfferDraft(session, proposal.id, mode === 'own');
  const catalog = useCatalog(session);
  if (!draft.isSuccess)
    return <ReadState query={draft} label="Loading the offer" />;
  if (!isMock && !catalog.data)
    return <ReadState query={catalog} label="Loading the offer" />;
  return (
    <>
      <DraftedOffer
        key={mode}
        {...{ proposal, session, mode, suggested, changesText }}
        draft={draft.data}
        catalog={catalog.data}
        {...rest}
      />
      {bar(true)}
    </>
  );
}

function DraftedOffer({
  proposal,
  session,
  mode,
  suggested,
  changesText,
  draft,
  catalog,
  command,
  onSend,
}) {
  /* The form keeps its first terms: saving the draft must not start it again */
  const [[start, source]] = useState(() =>
    startOf({ mode, draft, proposal, suggested }),
  );
  return (
    <>
      {changesText && (
        <Notice
          icon="pencil-line"
          title={`${proposal.contact.name} asks for changes`}
        >
          <Lines text={changesText} />
        </Notice>
      )}
      <OfferBuilder
        proposal={proposal}
        session={session}
        own={mode === 'own'}
        start={start}
        source={source}
        command={command}
        onSend={onSend}
        catalog={catalog}
        context={{
          score: proposal.analysis?.score,
          budgetNeedsApproval: proposal.budgetNeedsApproval,
          policy: catalog?.policy,
        }}
      />
    </>
  );
}

function SentOffer({
  proposal,
  header,
  version,
  declined,
  onApprove,
  command,
  tasks,
  isDemo,
}) {
  const { stage } = proposal;
  /* An address with a number always shows what was sent */
  const chosen = sentOffer(proposal, version);
  const old = olderOffer(proposal, version);
  const pending = chosen ? null : proposal.pendingApproval;
  const offer = pending?.terms ?? chosen ?? proposal.offer;
  const letter = useLetter(proposal, offer);
  const who = proposal.contact.name;
  const on = day(proposal.updatedAt);
  const to = (tab) => paths.reviewer.proposal(proposal.id, tab);
  if (!offer)
    return (
      <>
        {header}
        <EmptyCard
          title="No offer was sent"
          action={<ButtonLink to={to('')}>Open the summary</ButtonLink>}
        >
          The proposal was declined on {on}
        </EmptyCard>
      </>
    );
  const stubs = {
    offer: (
      <StubNote
        icon="hourglass"
        title={`Sent on ${day(offer.at ?? proposal.updatedAt)}`}
        note={`Waiting for the answer of ${who}`}
      />
    ),
    accepted: (
      <StubNote
        icon="circle-check"
        title={`Accepted on ${on}`}
        note={`${who} has accepted this offer`}
      >
        {isMock && (
          <ButtonLink kind="ghost" to={to('discussion')}>
            Open discussion
          </ButtonLink>
        )}
      </StubNote>
    ),
    declined: (
      <StubNote
        icon="circle-x"
        title={
          declined?.by === 'organizer'
            ? `Declined by ${who}`
            : 'Declined by Grab'
        }
        note={
          <>
            {on}
            {declined?.text && (
              <>
                <br />
                <Lines text={declined.text} />
              </>
            )}
          </>
        }
      />
    ),
  };
  const stub = pending ? (
    <StubNote
      icon="hourglass"
      title="Waiting for approval"
      note={`Leadership checks this offer. After that it goes to ${who}`}
    />
  ) : old ? (
    <StubNote icon="refresh-cw" title="Replaced by a newer offer">
      <ButtonLink kind="white" to={to('offer')}>
        Open the new offer
      </ButtonLink>
    </StubNote>
  ) : (
    (!proposal.pendingApproval && stubs[stage]) || (
      <StubNote
        icon="ticket"
        title={`Sent on ${day(offer.at)}`}
        note="A new offer is not sent yet"
      >
        <ButtonLink kind="white" to={to('offer')}>
          Open the new offer
        </ButtonLink>
      </StubNote>
    )
  );
  return (
    <>
      {header}
      <WideTicket label="Offer" stub={stub}>
        <OfferTerms
          offer={offer}
          title={pending ? 'Offer to approve' : `Offer to ${who}`}
          links={letter.links}
        />
      </WideTicket>
      {pending && isDemo && (
        <DemoNote>
          Leadership has no account here.{' '}
          <button
            className="link"
            type="button"
            disabled={command.isPending}
            onClick={onApprove}
          >
            Simulate the approval, and send the offer
          </button>
        </DemoNote>
      )}
      <ActionError error={command.error} />
      <div className="pair">
        <Card>
          <h2>What the organizer does</h2>
          <DutyList offer={offer} />
        </Card>
        {stage === 'accepted' && !old ? (
          tasks
        ) : (
          <Card>
            <h2>{pending ? 'Why it needs approval' : 'What happens next'}</h2>
            {pending ? (
              <ul className="bullets">
                {pending.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            ) : stage === 'declined' ? (
              <p className="muted">The proposal is closed</p>
            ) : old || stage !== 'offer' || proposal.pendingApproval ? (
              <p className="muted">
                This is the offer as it was sent. A newer one takes its place
              </p>
            ) : (
              <Steps
                items={[
                  {
                    state: 'done',
                    title: 'Grab sent the offer',
                    note: day(offer.at),
                  },
                  { title: `${who} accepts, asks for changes or declines` },
                  {
                    state: 'mine',
                    title: 'You send the partnership agreement',
                    note: 'Within 3\u00a0working\u00a0days',
                  },
                ]}
              />
            )}
          </Card>
        )}
      </div>
      {letter.dialog}
    </>
  );
}

/* mode: own (from nothing), change (a sent offer) or empty. suggested: the AI terms. bar: the decision bar */
export function ReviewerOffer({
  proposal,
  session,
  header,
  mode,
  version,
  suggested,
  changesText,
  declined,
  command,
  onSend,
  onApprove,
  tasks,
  bar,
  isDemo,
}) {
  const writing = isWriting(proposal, mode) && !sentOffer(proposal, version);
  return (
    <>
      {writing ? (
        <>
          {header}
          <WriteOffer
            {...{
              proposal,
              session,
              mode,
              suggested,
              changesText,
              command,
              onSend,
              bar,
            }}
          />
        </>
      ) : (
        <SentOffer
          {...{
            proposal,
            header,
            version,
            declined,
            onApprove,
            command,
            tasks,
            isDemo,
          }}
        />
      )}
      {!writing && bar(false)}
    </>
  );
}
