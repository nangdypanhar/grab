import { IconList, Lines } from '@/shared/ui/index.js';
import { day, listOf, num, usd } from '@/shared/lib/index.js';
import { dutyOf, partsOf } from '../model.js';
import '../offers.css';

export const Split = ({ offer }) => (
  <div className="split" aria-hidden="true">
    {partsOf(offer).map(([key, , color]) => (
      <span
        key={key}
        className={color}
        style={{ '--v': offer.parts[key].value || 1 }}
      />
    ))}
  </div>
);

/* The parts of an offer with their value and terms */
export function OfferTerms({ offer, title, forOrganizer, links }) {
  const { parts } = offer;
  const words = [
    parts.cash &&
      `${usd(parts.cash.value)} cash${forOrganizer ? ' for you' : ''}`,
    (parts.ride || parts.food || parts.express) &&
      `promo codes for ${forOrganizer ? 'your' : 'the'} guests`,
    parts.app && 'promotion in the Grab app',
  ].filter(Boolean);
  return (
    <>
      <h2>{title}</h2>
      <p className="num">{usd(offer.total)}</p>
      <p className="muted">Estimated value: {listOf(words)}</p>
      <Split offer={offer} />
      <ul className="parts">
        {partsOf(offer).map(([key, name, color]) => (
          <li key={key}>
            <span className={`key ${color}`} />
            <h3>{name}</h3>
            <p className="big-name">{usd(parts[key].value)}</p>
            <p className="muted">
              <Lines text={parts[key].terms} />
            </p>
          </li>
        ))}
      </ul>
      {links}
    </>
  );
}

export const DutyList = ({ offer }) => (
  <IconList
    items={offer.duties.map((key) => dutyOf(offer, key))}
    empty="Nothing in return"
  />
);

/* The letter follows the terms, so the two can never disagree */
export function Letter({ proposal, offer }) {
  const small = (text) => text.charAt(0).toLowerCase() + text.slice(1);
  const { parts } = offer;
  const line = (key) =>
    key === 'cash'
      ? [usd(parts.cash.value), small(parts.cash.terms)]
          .filter(Boolean)
          .join(', ')
      : parts[key].terms.replace(/\n/g, '. ');
  const cash = parts.cash?.value ?? 0;
  const less =
    proposal.cash > cash
      ? `You asked for ${usd(proposal.cash)} in cash. This offer includes ${cash ? usd(cash) : 'no cash'}. `
      : '';
  const left = proposal.asks
    .filter(([key, text]) => !parts[key] && !(cash && /cash/i.test(text)))
    .map(([, text]) => small(text));
  return (
    <>
      <p>Dear {proposal.contact.name},</p>
      <p>
        Thank you for inviting Grab to be part of {proposal.name}
        {proposal.date && ` on ${day(proposal.date)}`}
        {proposal.place && ` at ${proposal.place}`}. Our team has reviewed your
        proposal, and we are pleased to offer you a partnership for the event.
      </p>
      <h3>Why we want to support your event</h3>
      <p>
        {proposal.people
          ? `Your audience of ${proposal.crowd} matches the people who use Grab every day for rides, food and deliveries. With around ${num(proposal.people)} guests travelling to and from the venue, we can make getting there easier and more affordable.`
          : 'Your event brings many people to one place. We can make getting there and back easier and more affordable.'}
      </p>
      <h3>What Grab will provide</h3>
      <ul className="bullets">
        {partsOf(offer).map(([key, name]) => (
          <li key={key}>
            {name}: {line(key)}
          </li>
        ))}
      </ul>
      <p>
        Together, this package has an estimated value of {usd(offer.total)}.
      </p>
      {offer.duties.length > 0 && (
        <>
          <h3>What we ask in return</h3>
          <ul className="bullets">
            {offer.duties.map((key) => (
              <li key={key}>{dutyOf(offer, key)[1]}</li>
            ))}
          </ul>
        </>
      )}
      {(less || left.length > 0) && (
        <>
          <h3>About your other requests</h3>
          <p>
            {less}
            {left.length > 0 && `Not part of this offer: ${listOf(left)}.`}
          </p>
        </>
      )}
      {offer.note && (
        <>
          <h3>A note for you</h3>
          <p>
            <Lines text={offer.note} />
          </p>
        </>
      )}
      <h3>Next steps</h3>
      <p>
        The campaign runs from 2&nbsp;weeks before to 2&nbsp;weeks after the
        event. Once you accept, Grab sends the partnership agreement within
        3&nbsp;working&nbsp;days. You then share the final event materials for
        logo and branding approval. You receive the promo codes and banners
        7&nbsp;days before the event.
      </p>
      <p>
        Warm regards,
        <br />
        Grab Partnership Team
      </p>
    </>
  );
}
