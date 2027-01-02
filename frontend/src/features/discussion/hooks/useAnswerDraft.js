import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '../api.js';

const key = (session, ...rest) => ['answer-draft', session.accountId, ...rest];

/* A draft for other questions is not a draft for these */
export const useAnswerDraft = (session, id, askedId) =>
  useQuery({
    queryKey: key(session, id, askedId),
    queryFn: async () => {
      const draft = await api.getAnswerDraft(session, id);
      return draft?.askedId === askedId ? draft : null;
    },
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
/* scope: the saves run one after another, so an older one never wins */
export function useSaveAnswerDraft(session, id, askedId) {
  const client = useQueryClient();
  return useMutation({
    scope: { id: `answer-draft/${id}` },
    mutationFn: (changes) =>
      api.saveAnswerDraft(session, id, changes && { askedId, ...changes }),
    onSuccess: (draft) => client.setQueryData(key(session, id, askedId), draft),
  });
}
