import { sum, usd } from '../../shared/lib/format.js';

/* What Grab can give: [key, name, colour in the bar] */
export const PARTS = [
  ['cash', 'Cash', 'd1'],
  ['ride', 'GrabRide', 'd2'],
  ['food', 'GrabFood', 'd3'],
  ['express', 'GrabExpress', 'd5'],
  ['app', 'In-App Visibility', 'd4'],
];
/* What the organizer does in return: [icon, text] */
export const DUTIES = {
  logo: ['image', 'Put the Grab logo on all event materials and backdrops'],
  social: [
    'share-2',
    'Mention Grab in social posts before, during and after the event',
  ],
  booth: ['store', 'Give Grab a booth or promotional area at the venue'],
  mc: ['mic', 'Have the MC mention and thank Grab during the event'],
  only: ['car', 'Name Grab as your only transport partner'],
  codes: ['ticket-percent', 'Give the Grab promo codes to all guests'],
  report: ['file-text', 'Send a short report after the event'],
};
/* What a part looks like when it is added by hand */
export const DEFAULT_PARTS = {
  cash: { value: 1000, terms: 'Paid after the event, when your part is done' },
  ride: {
    value: 1000,
    terms: '500 rides at 50% off\nMax KHR 8,000 per ride\n1 ride per person',
  },
  food: {
    value: 600,
    terms:
      '400 orders at 30% off\nMax KHR 6,000 per order\n3 days around the event',
  },
  express: {
    value: 300,
    terms: '150 deliveries at 50% off\nMax KHR 8,000 per delivery',
  },
  app: { value: 1000, terms: 'Banner in the Grab app, 2 days' },
};
export const MAX_VALUE = 1e6;

/* The most cash a reviewer may offer without approval. These tiers are not the bands of the score */
export const CASH_TIERS = [
  [75, 5000],
  [55, 3000],
  [0, 0],
];
export const cashLimitFor = (score) =>
  score == null ? 0 : CASH_TIERS.find(([from]) => score >= from)[1];

/* The sent offer with this number. Sent offers never change */
export const sentOffer = ({ offers }, version) =>
  offers.find((offer) => offer.version === version) ?? null;
/* An offer that a newer one has replaced. The newest offer is not one of them */
export const olderOffer = ({ offers }, version) =>
  offers.slice(0, -1).find((offer) => offer.version === version) ?? null;

export const partsOf = (offer) => PARTS.filter(([key]) => offer.parts[key]);
export const totalOf = (offer) =>
  sum(Object.values(offer.parts).map(({ value }) => value));

/* Why an offer cannot go out without leadership. context: { score, budgetNeedsApproval } */
export function approvalReasons(offer, { score, budgetNeedsApproval }) {
  const limit = cashLimitFor(score);
  const cash = offer.parts.cash?.value ?? 0;
  return [
    cash > limit &&
      (score == null
        ? 'There is no AI score yet, so any cash needs approval'
        : `Cash is above your limit of ${usd(limit)} for a score of ${score}`),
    budgetNeedsApproval && 'The event budget can reach $50,000',
  ].filter(Boolean);
}

/* The one way out for an offer: the terms that are sent are the terms that are checked */
export function prepareOffer(draft, context) {
  const parts = Object.fromEntries(
    partsOf(draft).map(([key]) => [
      key,
      { value: draft.parts[key].value, terms: draft.parts[key].terms.trim() },
    ]),
  );
  const terms = {
    parts,
    duties: draft.duties.filter((key) => DUTIES[key]),
    note: (draft.note ?? '').trim(),
  };
  terms.total = totalOf(terms);
  const reasons = approvalReasons(terms, context);
  return reasons.length
    ? { type: 'approval', data: { terms, reasons } }
    : { type: 'offer', data: { terms } };
}

/* Reviewers write when it is their turn, or when they change an offer that is not answered yet */
export const isWriting = (proposal, mode) =>
  !proposal.pendingApproval &&
  (['new', 'replied', 'asked', 'changes'].includes(proposal.stage) ||
    (proposal.stage === 'offer' && ['change', 'own'].includes(mode)));

/* A short list for the analysis page: [name with its main term, value] */
export const briefOf = (offer) => ({
  total: totalOf(offer),
  rows: partsOf(offer).map(([key, name]) => {
    const { value, terms } = offer.parts[key];
    const main =
      key === 'app'
        ? terms.split(', ').at(-1)
        : terms.split('\n')[0].replace(/ at \d+% off/, '');
    return [key === 'cash' ? name : `${name}, ${main}`, value];
  }),
});
