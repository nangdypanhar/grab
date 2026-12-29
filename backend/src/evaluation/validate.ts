import type { z } from 'zod';
import type { CompanyConfig } from '../company-config/config.schema.js';
import {
  EvaluationError,
  type Evaluation,
  type Extraction,
  type Suggestion,
  type Understanding,
} from './contracts.js';

const reject = (): never => {
  throw new EvaluationError('invalid_output');
};
const must = (ok: boolean) => ok || reject();

export function parsed<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  return result.success ? result.data : reject();
}

export function checkExtraction({ pages }: Extraction) {
  must(new Set(pages.map((p) => p.page)).size === pages.length);
}

/** Every reference has to lead to a page of the version that was read. */
export function checkUnderstanding(
  { facts, evidence }: Understanding,
  extraction: Extraction,
  documentVersion: number,
) {
  const pages = new Set(extraction.pages.map((p) => p.page));
  must(
    Object.values(evidence).every(
      (e) => pages.has(e.page) && e.version === documentVersion,
    ),
  );
  must(facts.every((f) => f.evidence.every((key) => key in evidence)));
}

/** The captured criteria, with their maxima. A missing one is missing data, not zero. */
export function checkEvaluation(
  { criteria, score }: Evaluation,
  wanted: CompanyConfig['criteria'],
  evidence: Understanding['evidence'],
) {
  must(criteria.length === wanted.length);
  must(new Set(criteria.map((c) => c.id)).size === wanted.length);
  for (const c of criteria) {
    const target = wanted.find((w) => w.id === c.id);
    must(target?.weight === c.max && (c.points ?? 0) <= c.max);
    must(c.evidence.every((key) => key in evidence));
  }
  const total = criteria.some((c) => c.points === null)
    ? null
    : criteria.reduce((sum, c) => sum + c.points!, 0);
  must(score === total);
}

export function checkSuggestion(
  { suggestion }: Suggestion,
  config: Pick<CompanyConfig, 'products' | 'duties' | 'policy'>,
) {
  if (!suggestion) return;
  const products = new Set<string>(config.products.map((p) => p.key));
  const duties = new Set<string>(config.duties.map((d) => d.key));
  const parts = Object.entries(suggestion.parts);
  must(
    parts.length > 0 &&
      parts.every(
        ([key, part]) =>
          products.has(key) && part.value <= config.policy.maxValue,
      ),
  );
  must(suggestion.duties.every((key) => duties.has(key)));
  must(suggestion.total === parts.reduce((sum, [, p]) => sum + p.value, 0));
}
