import { EvaluationAdapters, EvaluationError } from './contracts.js';

const none = async (): Promise<never> => {
  throw new EvaluationError('unavailable');
};

/** What the application ships with: no AI service is chosen yet, so nothing is evaluated. */
export const unavailableAdapters: EvaluationAdapters = {
  extractor: { extract: none },
  understanding: { understand: none },
  evaluator: { evaluate: none },
  provider: { analyze: none },
  offers: { generate: none },
};
