import { AppError } from '../../shared/api/errors.js';
import { CRITERIA } from './model.js';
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

/* A recorded result in the shape of the backend, for the same card. Points stand where live counts checks */
export function getAiEvaluation(analysisId) {
  const analysis = recorded[analysisId];
  if (!analysis?.verdict) return null;
  const { score, criteria } = analysis;
  return {
    status: 'completed',
    evaluation: {
      overall_score: score,
      /* The limits of ai-engine/proposal_evaluator/scoring.py */
      recommendation:
        score >= 75
          ? 'recommended'
          : score >= 50
            ? 'needs_revision'
            : 'not_recommended',
      criteria: criteria.map(({ points, why, gap }, i) => ({
        id: i,
        name: CRITERIA[i][0],
        checks_met: points ?? 0,
        checks_total: CRITERIA[i][1],
        checks: [
          ...(why ? [{ met: true, check: why }] : []),
          ...(gap
            ? [{ met: false, check: `Not in the proposal: ${gap}` }]
            : []),
        ],
      })),
    },
  };
}
export function retryAiEvaluation() {
  throw new AppError(
    'demo-only',
    'The demo has no AI. The AI analysis tab plays back the recorded results',
  );
}
