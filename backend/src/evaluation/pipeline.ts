import type { CompanyConfig } from '../company-config/config.schema.js';
import {
  analysisSchema,
  evaluationSchema,
  extractionSchema,
  suggestionSchema,
  understandingSchema,
  type EvaluationAdapters,
  type EvaluationResult,
  type RunContext,
} from './contracts.js';
import {
  checkEvaluation,
  checkExtraction,
  checkSuggestion,
  checkUnderstanding,
  parsed,
} from './validate.js';

/** The five steps in order. An output is checked before the next step gets to see it. */
export async function evaluate(
  adapters: EvaluationAdapters,
  pdf: Buffer,
  config: CompanyConfig,
  context: RunContext,
): Promise<EvaluationResult> {
  const extraction = parsed(
    extractionSchema,
    await adapters.extractor.extract(pdf, context),
  );
  checkExtraction(extraction);
  const understanding = parsed(
    understandingSchema,
    await adapters.understanding.understand(extraction, context),
  );
  checkUnderstanding(understanding, extraction, context.documentVersion);
  const evaluation = parsed(
    evaluationSchema,
    await adapters.evaluator.evaluate(understanding, config.criteria, context),
  );
  checkEvaluation(evaluation, config.criteria, understanding.evidence);
  const analysis = parsed(
    analysisSchema,
    await adapters.provider.analyze(
      understanding,
      evaluation,
      config.policy,
      context,
    ),
  );
  const offer = parsed(
    suggestionSchema,
    await adapters.offers.generate(evaluation, config, context),
  );
  checkSuggestion(offer, config);
  return {
    // Page text is not kept: the file itself is the record
    extraction: {
      pages: extraction.pages.length,
      warnings: extraction.warnings,
    },
    understanding,
    evaluation,
    analysis,
    offer,
  };
}
