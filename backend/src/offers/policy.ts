import type { CompanyConfig } from '../company-config/config.schema.js';
import type { OfferTerms } from './offer.entity.js';

export interface OutgoingTerms {
  parts: OfferTerms['parts'];
  duties: string[];
  note: string;
  total: number;
}

export const cashLimit = (config: CompanyConfig, score: number | null) =>
  score === null
    ? 0
    : (config.policy.cash.tiers.find(
        (tier) => score >= tier.minScore && score <= tier.maxScore,
      )?.limit ?? 0);

const usd = (amount: number) => `$${amount.toLocaleString('en-US')}`;

/**
 * Why these exact terms cannot go out under this configuration, or an empty list. The total
 * is computed here: what the browser claims is only compared with it.
 */
export function checkOffer(
  config: CompanyConfig,
  terms: OutgoingTerms,
  score: number | null,
) {
  const problems: string[] = [];
  const products = new Set<string>(config.products.map((p) => p.key));
  const duties = new Set<string>(config.duties.map((d) => d.key));
  const parts = Object.entries(terms.parts);
  if (!parts.length) problems.push('Choose at least one part');
  if (parts.some(([key]) => !products.has(key)))
    problems.push('This offer holds a product that your company does not give');
  if (
    terms.duties.some((key) => !duties.has(key)) ||
    new Set(terms.duties).size !== terms.duties.length
  )
    problems.push('This offer holds a duty that your company does not ask for');
  if (
    parts.some(
      ([, part]) =>
        !Number.isInteger(part.value) ||
        part.value < 1 ||
        part.value > config.policy.maxValue,
    )
  )
    problems.push(
      `Each part is a whole amount between $1 and ${usd(config.policy.maxValue)}`,
    );
  const total = parts.reduce((sum, [, part]) => sum + part.value, 0);
  if (terms.total !== total)
    problems.push('The total does not match the parts');

  const cash = terms.parts.cash?.value ?? 0;
  if (cash > 0 && !config.policy.cash.sendsEnabled)
    problems.push(
      'Cash cannot be sent yet: nobody is named to approve it. Remove the cash to send this offer',
    );
  else if (cash > cashLimit(config, score))
    problems.push(
      `Cash of ${usd(cash)} is above your limit of ${usd(cashLimit(config, score))} and needs an approval that the portal cannot give yet`,
    );
  return { problems, total };
}

export function sentTerms(
  config: CompanyConfig,
  terms: OutgoingTerms,
): OfferTerms {
  return {
    parts: Object.fromEntries(
      Object.entries(terms.parts).map(([key, part]) => [
        key,
        { value: part.value, terms: part.terms.trim() },
      ]),
    ),
    duties: terms.duties,
    note: terms.note.trim(),
    labels: {
      products: Object.fromEntries(
        config.products
          .filter((p) => p.key in terms.parts)
          .map((p) => [p.key, p.name]),
      ),
      duties: Object.fromEntries(
        config.duties
          .filter((d) => terms.duties.includes(d.key))
          .map((d) => [d.key, d.text]),
      ),
    },
  };
}
