import { isMock, request } from '@/shared/api/index.js';
import { analysisSchema, runSchema } from './schema.js';

/* One entry point for each action. In the demo it plays back recorded results, live it calls the backend */
const mock = () => import('./mock.js');

export const getAnalysis = async (session, id) =>
  isMock
    ? (await mock()).getAnalysis(session, id)
    : request(`/analyses/${encodeURIComponent(id)}`, {
        schema: analysisSchema,
      });
export const runAnalysis = async (session, input) =>
  isMock
    ? (await mock()).runAnalysis(session, input)
    : request(`/proposals/${encodeURIComponent(input.proposalId)}/analyses`, {
        method: 'POST',
        body: { documentVersion: input.documentVersion },
        schema: runSchema,
      });

export const getAiEvaluation = async (proposalId, analysisId) =>
  isMock
    ? (await mock()).getAiEvaluation(analysisId)
    : request(
        `/proposal-evaluations/by-proposal/${encodeURIComponent(proposalId)}`,
      );

export const retryAiEvaluation = async (proposalId) =>
  isMock
    ? (await mock()).retryAiEvaluation()
    : request(`/proposal-evaluations/retry/${encodeURIComponent(proposalId)}`, {
        method: 'POST',
      });
