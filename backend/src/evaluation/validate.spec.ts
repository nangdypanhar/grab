import { GRAB_CONFIG } from '../company-config/defaults.js';
import {
  analysisSchema,
  evaluationSchema,
  extractionSchema,
  suggestionSchema,
  understandingSchema,
} from './contracts.js';
import * as examples from './examples.js';
import {
  checkEvaluation,
  checkExtraction,
  checkSuggestion,
  checkUnderstanding,
  parsed,
} from './validate.js';

describe('synthetic examples', () => {
  it('pass the checks a real output has to pass', () => {
    const extraction = parsed(extractionSchema, examples.exampleExtraction);
    checkExtraction(extraction);
    const understanding = parsed(
      understandingSchema,
      examples.exampleUnderstanding,
    );
    checkUnderstanding(understanding, extraction, 1);
    checkEvaluation(
      parsed(evaluationSchema, examples.exampleEvaluation),
      GRAB_CONFIG.criteria,
      understanding.evidence,
    );
    parsed(analysisSchema, examples.exampleAnalysis);
    checkSuggestion(
      parsed(suggestionSchema, examples.exampleSuggestion),
      GRAB_CONFIG,
    );
  });
  it('rejects a criterion that does not fit the captured configuration', () => {
    const wrong = structuredClone(examples.exampleEvaluation);
    wrong.criteria[0].max = 40;
    expect(() =>
      checkEvaluation(
        wrong,
        GRAB_CONFIG.criteria,
        examples.exampleUnderstanding.evidence,
      ),
    ).toThrow('invalid_output');
  });
});
