/**
 * Synthetic examples of each output, for the people who will build the real service. Nothing
 * here is a result about any real proposal, and the application never serves or stores them.
 * validate.spec.ts holds them to the same checks a real output has to pass.
 */
import type {
  Analysis,
  Evaluation,
  Extraction,
  Suggestion,
  Understanding,
} from './contracts.js';

export const exampleExtraction: Extraction = {
  pages: [
    { page: 1, text: 'Example Night Market. 2,000 visitors expected.' },
    { page: 2, text: 'We offer a stage logo and two social posts.' },
  ],
  warnings: [],
};

export const exampleUnderstanding: Understanding = {
  facts: [
    { name: 'audience', value: '2,000 visitors', evidence: ['crowd'] },
    { name: 'gives', value: 'stage logo, two posts', evidence: ['gives'] },
  ],
  missing: ['Event date', 'How the results will be reported'],
  evidence: {
    crowd: { text: '2,000 visitors expected', page: 1, version: 1 },
    gives: { text: 'a stage logo and two social posts', page: 2, version: 1 },
  },
};

const criterion = {
  why: 'Example reasoning',
  gap: '',
  assumption: '',
};

/** Fits the criteria of GRAB_CONFIG. */
export const exampleEvaluation: Evaluation = {
  criteria: [
    { ...criterion, id: 'audience', points: 24, max: 30, evidence: ['crowd'] },
    { ...criterion, id: 'mobility', points: 0, max: 25, evidence: [] },
    { ...criterion, id: 'measurable', points: 10, max: 20, evidence: [] },
    {
      ...criterion,
      id: 'visibility',
      points: 20,
      max: 25,
      evidence: ['gives'],
    },
  ],
  score: 54,
};

export const exampleAnalysis: Analysis = {
  action: 'counter',
  verdict: 'Worth a smaller in-kind offer',
  reasons: [{ claim: 'The crowd fits', evidence: 'Page 1' }],
  risks: [{ claim: 'No date is given', evidence: 'Not in the file' }],
  assumption: 'The visitor number is the organizer’s own estimate',
  askFor: ['The event date'],
};

export const exampleSuggestion: Suggestion = {
  suggestion: {
    parts: { ride: { value: 500, terms: 'Ride codes for visitors' } },
    duties: ['logo'],
    note: '',
    total: 500,
  },
  reason: '',
};
