/**
 * What the application asks of an evaluation, and what it accepts back. These are
 * responsibilities, not a wire format: one external service may implement several of them.
 * No implementation here calls anything outside the process.
 */
import { z } from 'zod';
import type { CompanyConfig } from '../company-config/config.schema.js';

export interface RunContext {
  runId: string;
  documentId: string;
  documentVersion: number;
  configVersion: number;
  evidenceSeq: number;
  /** Aborts when the run is out of time. Adapters pass it to whatever they call. */
  signal: AbortSignal;
}

const text = (max: number) => z.string().max(max);
const keys = z.array(text(100)).max(100);
const claims = z
  .array(z.strictObject({ claim: text(2000), evidence: text(2000) }))
  .max(50);

export const extractionSchema = z.strictObject({
  pages: z
    .array(z.strictObject({ page: z.int().positive(), text: text(100_000) }))
    .min(1)
    .max(500),
  warnings: z.array(text(500)).max(100),
});

export const understandingSchema = z.strictObject({
  facts: z
    .array(
      z.strictObject({ name: text(100), value: text(2000), evidence: keys }),
    )
    .max(200),
  missing: z.array(text(500)).max(100),
  /* Each fact points here, and each entry points at a page of one version */
  evidence: z.record(
    text(100),
    z.strictObject({
      text: text(2000),
      page: z.int().positive(),
      version: z.int().positive(),
    }),
  ),
});

export const evaluationSchema = z.strictObject({
  criteria: z
    .array(
      z.strictObject({
        id: text(40),
        /* null: nothing to judge it by. 0: judged, and worth nothing */
        points: z.int().min(0).nullable(),
        max: z.int().positive(),
        why: text(2000),
        evidence: keys,
        gap: text(2000),
        assumption: text(2000),
      }),
    )
    .min(1)
    .max(10),
  score: z.int().min(0).max(100).nullable(),
});

export const analysisSchema = z.strictObject({
  action: z.enum(['offer', 'counter', 'decline']),
  verdict: text(2000),
  reasons: claims,
  risks: claims,
  assumption: text(2000),
  askFor: z.array(text(500)).max(50),
});

export const suggestionSchema = z.strictObject({
  /* null with a reason: the generator has nothing to suggest */
  suggestion: z
    .strictObject({
      parts: z.record(
        text(30),
        z.strictObject({ value: z.int().positive(), terms: text(2000) }),
      ),
      duties: z.array(text(30)).max(30),
      note: text(2000),
      total: z.int().positive(),
    })
    .nullable(),
  reason: text(500),
});

export type Extraction = z.infer<typeof extractionSchema>;
export type Understanding = z.infer<typeof understandingSchema>;
export type Evaluation = z.infer<typeof evaluationSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type Suggestion = z.infer<typeof suggestionSchema>;

export interface EvaluationResult {
  extraction: { pages: number; warnings: string[] };
  understanding: Understanding;
  evaluation: Evaluation;
  analysis: Analysis;
  offer: Suggestion;
}

export interface PdfExtractor {
  /** The bytes come from the document service. No storage or database access is handed over. */
  extract(pdf: Buffer, context: RunContext): Promise<Extraction>;
}
export interface DocumentUnderstanding {
  understand(
    extraction: Extraction,
    context: RunContext,
  ): Promise<Understanding>;
}
export interface ProposalEvaluator {
  evaluate(
    understanding: Understanding,
    criteria: CompanyConfig['criteria'],
    context: RunContext,
  ): Promise<Evaluation>;
}
export interface AnalysisProvider {
  analyze(
    understanding: Understanding,
    evaluation: Evaluation,
    policy: CompanyConfig['policy'],
    context: RunContext,
  ): Promise<Analysis>;
}
export interface OfferGenerator {
  generate(
    evaluation: Evaluation,
    config: Pick<CompanyConfig, 'products' | 'duties' | 'policy'>,
    context: RunContext,
  ): Promise<Suggestion>;
}

/** The five together. Injected, so tests can put deterministic ones in their place. */
export abstract class EvaluationAdapters {
  abstract readonly extractor: PdfExtractor;
  abstract readonly understanding: DocumentUnderstanding;
  abstract readonly evaluator: ProposalEvaluator;
  abstract readonly provider: AnalysisProvider;
  abstract readonly offers: OfferGenerator;
}

export type EvaluationErrorCode =
  | 'unavailable'
  | 'timeout'
  | 'invalid_output'
  | 'provider_error'
  | 'input_missing'
  | 'abandoned';

/** The only thing about a failure that is stored or logged: never the provider's message. */
export class EvaluationError extends Error {
  constructor(readonly code: EvaluationErrorCode) {
    super(code);
    this.name = 'EvaluationError';
  }
}
