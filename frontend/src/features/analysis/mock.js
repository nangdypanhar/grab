import { AppError } from '../../shared/api/errors.js';
import recorded from './fixtures.json' with { type: 'json' };

const RUN_TIME = 1950;
const reviewersOnly = (session) => {
  if (session?.role !== 'reviewer')
    throw new AppError('forbidden', 'Only reviewers can see the analysis');
};

export function getAnalysis(session, id) {
  reviewersOnly(session);
  const analysis = recorded[id];
  if (!analysis?.verdict)
    throw new AppError('not-found', 'This analysis was not found');
  return analysis;
}

/* The demo has no AI. It plays back a recorded result: the second one when there are new answers, or no score for a new PDF */
export async function runAnalysis(session, { proposalId }) {
  reviewersOnly(session);
  await new Promise((resolve) => {
    setTimeout(resolve, RUN_TIME);
  });
  const found = recorded[`${proposalId}:2`] ?? recorded[`${proposalId}:1`];
  return {
    analysisId: found?.verdict ? found.id : null,
    score: found?.score ?? null,
  };
}
