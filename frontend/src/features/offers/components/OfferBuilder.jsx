import { useEffect, useRef, useState } from 'react';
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
import { isMock } from '@/shared/api/index.js';
import { usd } from '@/shared/lib/index.js';
import {
  DEFAULT_PARTS,
  DUTIES,
  MAX_VALUE,
  PARTS,
  allowedBy,
  approvalReasons,
  cashLimitFor,
  partsOf,
  policyLimit,
  prepareOffer,
  stageSeqOf,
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

function PartRow({ partKey, name, part, fallback, max }) {
  const { value, terms } = part ?? fallback;
  const { check, message } = useCheck(
    `value-${partKey}`,
    `Enter a whole amount between $1 and ${usd(max)}`,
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
          max={max}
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
  const { score, policy } = context;
  const noCash = score == null || policy?.cash.sendsEnabled === false;
  const limit = policy ? policyLimit(score, policy.cash) : cashLimitFor(score);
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
            <b>{context.policy ? 'Cannot be sent yet' : 'Needs approval'}</b>
            {reasons.join('. ')}
          </span>
        </p>
      ) : (
        <p className="limit">
          <Icon name="circle-check" />
          <span>
            <b>Within your limits</b>
            {noCash
              ? 'No cash in this offer'
              : `Up to ${usd(limit)} cash for a score of ${score}`}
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
  catalog,
  command,
  onSend,
}) {
  /* Live: the company's own products and duties. Demo: the five and seven of Grab */
  const begin = catalog ? allowedBy(catalog, start) : start;
  const products = catalog
    ? catalog.products.map((p) => [
        p.key,
        p.name,
        { value: p.defaultValue, terms: p.defaultTerms },
      ])
    : PARTS.map(([key, name]) => [key, name, DEFAULT_PARTS[key]]);
  const duties = catalog
    ? catalog.duties.map((d) => [d.key, d.text])
    : Object.entries(DUTIES).map(([key, [, text]]) => [key, text]);
  const max = catalog?.policy.maxValue ?? MAX_VALUE;
  /* The sent offer keeps these names and texts, so the preview shows them too */
  const labels = catalog && {
    products: Object.fromEntries(products.map(([key, name]) => [key, name])),
    duties: Object.fromEntries(duties),
  };
  const named = (offer) => (labels ? { ...offer, labels } : offer);
  const [draft, setDraft] = useState(begin);
  const [checked, setChecked] = useState(null);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const save = useSaveOfferDraft(session, proposal.id, own);
  const form = useRef(null);
  const saving = useRef(null);
  /* Closing the dialog takes a send back as long as it has not left */
  const closes = useRef(0);
  const close = () => {
    closes.current += 1;
    setOpen(false);
  };
  /* So does leaving the page */
  useEffect(
    () => () => {
      closes.current += 1;
    },
    [],
  );
  const change = () => {
    const next = readDraft(form.current.querySelector('form'));
    setDraft(next);
    /* save.error shows a failure */
    saving.current = save.mutateAsync(next).catch(() => {});
  };
  const check = (_, element) => {
    command.reset();
    setChecked({
      ...prepareOffer(readDraft(element), context),
      seq: stageSeqOf(proposal),
    });
    setOpen(true);
  };
  const send = async () => {
    if (sending || command.isPending) return;
    setSending(true);
    const { type, data, seq } = checked;
    try {
      /* A save that is still on its way would bring the draft back after the send */
      const asked = closes.current;
      await saving.current;
      if (closes.current !== asked) return;
      await onSend({
        type,
        data: isMock ? data : { ...data, expectedStageSeq: seq },
      });
    } catch {
      return; /* the dialog shows command.error, and the draft stays */
    } finally {
      setSending(false);
    }
    setOpen(false);
    /* Live, sending clears the drafts itself. A delete from here could erase a newer one */
    if (isMock) save.mutate(null);
  };
  const reasons = checked?.data.reasons ?? [];
  const blocked = !isMock && reasons.length > 0;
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
              {products.map(([key, name, fallback]) => (
                <PartRow
                  key={key}
                  partKey={key}
                  name={name}
                  part={begin.parts[key]}
                  fallback={fallback}
                  max={max}
                />
              ))}
            </ChoiceGroup>
          </section>
          <section className="card">
            <h2 className="big-name">What the organizer does</h2>
            <div className="checks one">
              {duties.map(([key, text]) => (
                <Checkbox
                  key={key}
                  name="duty"
                  value={key}
                  defaultChecked={begin.duties.includes(key)}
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
              defaultValue={begin.note}
              hint="It becomes part of the letter"
            />
          </section>
          <ActionError error={save.error} />
        </Form>
        <Bill offer={named(draft)} context={context} />
      </div>
      <Dialog
        className="letter"
        open={open}
        onClose={close}
        labelledBy="t-send"
      >
        {checked && (
          <>
            <DialogHead
              id="t-send"
              title={
                blocked
                  ? 'This offer cannot be sent yet'
                  : reasons.length
                    ? 'This offer needs approval'
                    : `Send this offer to ${who}?`
              }
              onClose={close}
            />
            {reasons.length > 0 && (
              <Notice icon="triangle-alert">
                {reasons.join('. ')}.
                {!blocked &&
                  ' The organizer sees nothing until leadership has approved it'}
              </Notice>
            )}
            <Letter proposal={proposal} offer={named(checked.data.terms)} />
            <ActionError error={command.error} />
            <div className="actions stay">
              <Button onClick={close}>Go back</Button>
              {!blocked && (
                <Button
                  kind="main"
                  disabled={sending || command.isPending}
                  onClick={send}
                >
                  {reasons.length
                    ? 'Request approval'
                    : `Send offer, ${usd(checked.data.terms.total)}`}
                </Button>
              )}
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
