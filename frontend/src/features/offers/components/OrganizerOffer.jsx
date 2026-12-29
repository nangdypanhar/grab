import { useState } from 'react';
import {
  ActionError,
  Button,
  ButtonLink,
  Dialog,
  EmptyCard,
  Field,
  Form,
  Steps,
  StubNote,
  WideTicket,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { addDays, day, paths, usd } from '@/shared/lib/index.js';
import { dutyOf, olderOffer } from '../model.js';
import { useLetter } from '../hooks/useLetter.jsx';
import { DutyList, OfferTerms } from './OfferBits.jsx';

const DAYS_3 = 'Within 3\u00a0working\u00a0days';

function AnswerDialogs({ offer, open, onClose, onAnswer, command }) {
  const cash = offer.parts.cash?.value;
  const back = <Button onClick={onClose}>Go back</Button>;
  const answer = (type, data) =>
    !command.isPending && onAnswer(type, { offerId: offer.id, ...data });
  const error = <ActionError error={command.error} />;
  return (
    <>
      <Dialog
        open={open === 'accepted'}
        onClose={onClose}
        labelledBy="t-accept"
      >
        <h2 id="t-accept" tabIndex={-1} data-autofocus>
          Accept this offer?
        </h2>
        <p className="num">{usd(offer.total)}</p>
        <p className="muted">
          Estimated value
          {cash
            ? `, ${usd(cash)} of it in cash, paid after the event`
            : ', without cash'}
        </p>
        {offer.duties.length > 0 && (
          <>
            <h3>What you must do</h3>
            <ul className="bullets">
              {offer.duties.map((key) => (
                <li key={key}>{dutyOf(offer, key)[1]}</li>
              ))}
            </ul>
          </>
        )}
        {error}
        <div className="actions">
          {back}
          <Button
            kind="main"
            disabled={command.isPending}
            onClick={() => answer('accepted')}
          >
            Accept offer
          </Button>
        </div>
      </Dialog>
      <Dialog open={open === 'changes'} onClose={onClose} labelledBy="t-ask">
        <Form
          onSubmit={(data) => answer('changes', { text: data.get('what') })}
        >
          <h2 id="t-ask">Ask for changes</h2>
          <Field
            id="what"
            label="What should change?"
            rows={4}
            error="Write what should change"
            hint="Grab reads your message and sends a new offer. You cannot accept the current one after that"
            data-autofocus
          />
          {error}
          <div className="actions">
            {back}
            <Button kind="main" type="submit" disabled={command.isPending}>
              Send request
            </Button>
          </div>
        </Form>
      </Dialog>
      <Dialog
        open={open === 'declined'}
        onClose={onClose}
        labelledBy="t-decline"
      >
        <Form
          onSubmit={(data) => answer('declined', { text: data.get('reason') })}
        >
          <h2 id="t-decline" tabIndex={-1} data-autofocus>
            Decline this offer?
          </h2>
          <p className="muted">You cannot accept it later</p>
          <Field
            id="reason"
            label="Reason (optional)"
            rows={4}
            required={false}
          />
          {error}
          <div className="actions">
            {back}
            <Button kind="danger" type="submit" disabled={command.isPending}>
              Decline offer
            </Button>
          </div>
        </Form>
      </Dialog>
    </>
  );
}

function Stub({ proposal, isOld, onOpen }) {
  const to = (tab) => paths.organizer.proposal(proposal.id, tab);
  const on = day(proposal.updatedAt);
  const talk = isMock && (
    <ButtonLink kind="ghost" to={to('discussion')}>
      Open discussion
    </ButtonLink>
  );
  if (isOld)
    return (
      <StubNote
        icon="refresh-cw"
        title="Replaced by a newer offer"
        note="You can no longer answer this one"
      >
        <ButtonLink kind="white" to={to('offer')}>
          Open the new offer
        </ButtonLink>
      </StubNote>
    );
  switch (proposal.stage) {
    case 'offer':
      return (
        <div className="answer">
          <h2 tabIndex={-1} data-result>
            Your answer
          </h2>
          <Button kind="white" onClick={() => onOpen('accepted')}>
            Accept offer
          </Button>
          <Button kind="ghost" onClick={() => onOpen('changes')}>
            Ask for changes
          </Button>
          <Button kind="quiet" onClick={() => onOpen('declined')}>
            Decline
          </Button>
        </div>
      );
    case 'accepted':
      return (
        <StubNote
          icon="circle-check"
          title={`Accepted on ${on}`}
          note={
            'Grab sends the partnership agreement within 3\u00a0working\u00a0days'
          }
        >
          {talk}
        </StubNote>
      );
    case 'changes':
      return (
        <StubNote
          icon="pencil-line"
          title={`Changes requested on ${on}`}
          note="Grab will send you a new offer"
        >
          {talk}
        </StubNote>
      );
    case 'declined':
      return (
        <StubNote
          icon="circle-x"
          title={`Declined on ${on}`}
          note="You can send a new proposal for another event"
        >
          <ButtonLink kind="ghost" to={paths.organizer.newProposal}>
            New proposal
          </ButtonLink>
        </StubNote>
      );
    default:
      return (
        <StubNote
          icon="hourglass"
          title="Grab is working on a new offer"
          note="You can no longer answer this one"
        >
          {talk}
        </StubNote>
      );
  }
}

/* version: an earlier offer to read. onAnswer(type, data) puts the answer on the case. tasks: the checklist after an acceptance */
export function OrganizerOffer({
  proposal,
  header,
  version,
  command,
  onAnswer,
  tasks,
}) {
  const [open, setOpen] = useState(null);
  const old = olderOffer(proposal, version);
  const offer = old ?? proposal.offer;
  const letter = useLetter(proposal, offer);
  if (!offer) {
    return (
      <>
        {header}
        <EmptyCard
          title="No offer yet"
          action={
            <ButtonLink kind="main" to={paths.organizer.proposal(proposal.id)}>
              Open the overview
            </ButtonLink>
          }
        >
          Grab is still working on your proposal
        </EmptyCard>
      </>
    );
  }
  const { stage, date } = proposal;
  const next =
    stage === 'changes'
      ? [
          {
            state: 'done',
            title: 'You asked for changes',
            note: day(proposal.updatedAt),
          },
          { title: 'Grab sends a new offer' },
          { state: 'mine', title: 'You answer the new offer' },
        ]
      : [
          { state: 'mine', title: 'You accept the offer' },
          { title: 'Grab sends the partnership agreement', note: DAYS_3 },
          {
            state: 'mine',
            title: 'You share the final event materials',
            note: 'For logo and branding approval',
          },
          {
            title: 'Grab sends the promo codes and banners',
            note: date
              ? `7\u00a0days before the event, on ${day(addDays(date, -7))}`
              : '7 days before the event',
          },
        ];
  /* A failed answer keeps the dialog open, with the reason in it */
  const answer = (type, data) =>
    onAnswer(type, data).then(
      () => setOpen(null),
      () => {},
    );
  return (
    <>
      {header}
      <WideTicket
        label="Offer from Grab"
        stub={
          <Stub
            proposal={proposal}
            isOld={!!old}
            onOpen={(which) => {
              command.reset();
              setOpen(which);
            }}
          />
        }
      >
        <OfferTerms
          offer={offer}
          title="Offer from Grab"
          forOrganizer
          links={letter.links}
        />
      </WideTicket>
      {!old && stage !== 'declined' && (
        <div className="pair">
          <section className="card">
            <h2>What you must do</h2>
            <DutyList offer={offer} />
          </section>
          {stage === 'accepted' ? (
            tasks
          ) : (
            <section className="card">
              <h2>What happens next</h2>
              <Steps items={next} />
              {stage === 'offer' && (
                <p className="foot">
                  The campaign runs from 2&nbsp;weeks before to 2&nbsp;weeks
                  after the event
                </p>
              )}
            </section>
          )}
        </div>
      )}
      {stage === 'offer' && !old && (
        <AnswerDialogs
          offer={offer}
          open={open}
          onClose={() => setOpen(null)}
          onAnswer={answer}
          command={command}
        />
      )}
      {letter.dialog}
    </>
  );
}
