import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { isMock } from '@/shared/api/index.js';
import * as api from '../api.js';

/* state: the analysis of the proposal, as the case knows it. Without a score there is nothing to read.
   A recorded result never changes, a new run gets a new id */
export function useAnalysis(session, state) {
  /* Live has no route for a result yet, so nothing is asked for */
  const enabled = isMock && !!state && state.score != null && !!state.id;
  return useQuery({
    queryKey: ['analysis', session.accountId, state?.id],
    queryFn: () => api.getAnalysis(session, state.id),
    enabled,
    staleTime: Infinity,
  });
}

export const useRunAnalysis = (session) =>
  useMutation({ mutationFn: (input) => api.runAnalysis(session, input) });

export function useAiEvaluation(proposalId, analysisId) {
  return useQuery({
    queryKey: ['ai-evaluation', proposalId, analysisId],
    queryFn: () => api.getAiEvaluation(proposalId, analysisId),
    enabled: !!proposalId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'processing' ? 5000 : false;
    },
  });
}

export const RUN_STEPS = [
  'Reading the answers',
  'Finding the facts',
  'Scoring',
];
/* Which step to show. It starts when the running view opens */
export function useRunStep() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => setStep((now) => Math.min(now + 1, RUN_STEPS.length - 1)),
      650,
    );
    return () => clearInterval(timer);
  }, []);
  return step;
}
