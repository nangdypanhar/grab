import { useRef, useState } from 'react';
import {
  ActionError,
  Button,
  Checkbox,
  ChoiceGroup,
  Dialog,
  DialogHead,
  Field,
  Form,
  Icon,
  Notice,
  Tear,
  useCheck,
} from '@/shared/ui/index.js';
import { usd } from '@/shared/lib/index.js';
import {
  DEFAULT_PARTS,
  DUTIES,
  MAX_VALUE,
  PARTS,
  approvalReasons,
  cashLimitFor,
  partsOf,
  prepareOffer,
  totalOf,
} from '../model.js';
import { useSaveOfferDraft } from '../hooks/useOfferDraft.js';
import { Letter, Split } from './OfferBits.jsx';

function readDraft(form) {
  const data = new FormData(form);
  const parts = {};
  for (const key of data.getAll('part'))
    parts[key] = {
      value: Math.min(
        MAX_VALUE,
        Math.max(0, Math.round(Number(data.get(`value-${key}`))) || 0),
      ),
      terms: data.get(`terms-${key}`),
    };
  return { parts, duties: data.getAll('duty'), note: data.get('note') };
}

function PartRow({ partKey, name, part }) {
  const { value, terms } = part ?? DEFAULT_PARTS[partKey];
  const { check, message } = useCheck(
    `value-${partKey}`,
    `Enter a whole amount between $1 and ${usd(MAX_VALUE)}`,
  );
  return (
    <div className="term">
      <Checkbox name="part" value={partKey} defaultChecked={!!part}>
        {name}
      </Checkbox>
      <div className="money">
        <span aria-hidden="true">$</span>
        <input
          type="number"
          name={`value-${partKey}`}
          defaultValue={value}
          min="1"
          max={MAX_VALUE}
          step="1"
          required
          inputMode="numeric"
          aria-label={`${name}, value in US dollars`}
          {...check}
        />
      </div>
      <textarea
        name={`terms-${partKey}`}
        rows={partKey === 'cash' || partKey === 'app' ? 1 : 3}
        aria-label={`${name}, conditions`}
        defaultValue={terms}
      />
      {message}
    </div>
  );
}

function Bill({ offer, context }) {
  const reasons = approvalReasons(offer, context);
  const { score } = context;
  return (
    <section className="card slim ticket beside" aria-label="Offer total">
      <h2>Offer total</h2>
      <p className="num" role="status">
        {usd(totalOf(offer))}
      </p>
      <Split offer={offer} />
      <ul className="bill-rows">
        {partsOf(offer).map(([key, name, color]) => (
          <li key={key}>
            <span className={`key ${color}`} />
            {name}
            <b>{usd(offer.parts[key].value)}</b>
          </li>
        ))}
        {!partsOf(offer).length && <li>Nothing offered yet</li>}
      </ul>
      <Tear />
      {reasons.length ? (
        <p className="limit">
          <Icon name="triangle-alert" />
          <span>
            <b>Needs approval</b>
            {reasons.join('. ')}
          </span>
        </p>
      ) : (
        <p className="limit">
          <Icon name="circle-check" />
          <span>
            <b>Within your limits</b>
            {score == null
              ? 'No cash in this offer'
              : `Up to ${usd(cashLimitFor(score))} cash for a score of ${score}`}
          </span>
        </p>
      )}
    </section>
  );
}

/* start: the terms to begin with, source says where they come from. context: { score, budgetNeedsApproval }.
   own: it was started empty. onSend gets the action of prepareOffer: an offer, or a request for approval */
export function OfferBuilder({
  proposal,
  session,
  own,
  start,
  source,
  context,
  command,
  onSend,
}) {
  const [draft, setDraft] = useState(start);
  const [checked, setChecked] = useState(null);
  const [open, setOpen] = useState(false);
  const save = useSaveOfferDraft(session, proposal.id, own);
  const form = useRef(null);
  const change = () => {
    const next = readDraft(form.current.querySelector('form'));
    setDraft(next);
    save.mutate(next);
  };
  const check = (_, element) => {
    command.reset();
    setChecked(prepareOffer(readDraft(element), context));
    setOpen(true);
  };
  const send = async () => {
    if (command.isPending) return;
    try {
      await onSend(checked);
    } catch {
      return; /* the dialog shows command.error, and the draft stays */
    }
    setOpen(false);
    save.mutate(null);
  };
  const reasons = checked?.data.reasons ?? [];
  const who = proposal.contact.name;
  return (
    <>
      <div className="work build" ref={form}>
        <Form className="wide" id="terms" onSubmit={check} onInput={change}>
          <section className="card">
            <div className="card-head">
              <h2 className="big-name">What Grab gives</h2>
              <span className="muted">{source}</span>
            </div>
            <ChoiceGroup
              id="part"
              legend="Parts of the offer"
              hiddenLegend
              error="Choose at least one part"
            >
              {PARTS.map(([key, name]) => (
                <PartRow
                  key={key}
                  partKey={key}
                  name={name}
                  part={start.parts[key]}
                />
              ))}
            </ChoiceGroup>
          </section>
          <section className="card">
            <h2 className="big-name">What the organizer does</h2>
            <div className="checks one">
              {Object.entries(DUTIES).map(([key, [, text]]) => (
                <Checkbox
                  key={key}
                  name="duty"
                  value={key}
                  defaultChecked={start.duties.includes(key)}
                >
                  {text}
                </Checkbox>
              ))}
            </div>
            <Field
              id="note"
              label="Note to the organizer (optional)"
              rows={2}
              required={false}
              defaultValue={start.note}
              hint="It becomes part of the letter"
            />
          </section>
          <ActionError error={save.error} />
        </Form>
        <Bill offer={draft} context={context} />
      </div>
      <Dialog
        className="letter"
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="t-send"
      >
        {checked && (
          <>
            <DialogHead
              id="t-send"
              title={
                reasons.length
                  ? 'This offer needs approval'
                  : `Send this offer to ${who}?`
              }
              onClose={() => setOpen(false)}
            />
            {reasons.length > 0 && (
              <Notice icon="triangle-alert">
                {reasons.join('. ')}. The organizer sees nothing until
                leadership has approved it
              </Notice>
            )}
            <Letter proposal={proposal} offer={checked.data.terms} />
            <ActionError error={command.error} />
            <div className="actions stay">
              <Button onClick={() => setOpen(false)}>Go back</Button>
              <Button kind="main" disabled={command.isPending} onClick={send}>
                {reasons.length
                  ? 'Request approval'
                  : `Send offer, ${usd(checked.data.terms.total)}`}
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
