import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isMock } from '@/shared/api/index.js';
import * as api from '../api.js';

const key = (session, id, own) => [
  'offer-draft',
  session.accountId,
  id,
  own ? 'own' : 'suggested',
];

export const useCatalog = (session) =>
  useQuery({
    queryKey: ['catalog', session.accountId],
    queryFn: api.getCatalog,
    enabled: !isMock,
  });

/* own: the offer that was started empty. It is kept next to the one that follows the suggestion */
export const useOfferDraft = (session, id, own) =>
  useQuery({
    queryKey: key(session, id, own),
    queryFn: () => api.getDraft(session, id, own),
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
/* scope: the saves run one after another, so an older one never wins. null removes both drafts */
export function useSaveOfferDraft(session, id, own) {
  const client = useQueryClient();
  const newest = useRef(null);
  return useMutation({
    scope: { id: `offer-draft/${id}` },
    onMutate: (draft) => {
      newest.current = draft;
    },
    /* Every save holds the whole draft, so one that a newer one has overtaken is not sent */
    mutationFn: async (draft) => {
      if (draft && draft !== newest.current) return false;
      await api.saveDraft(session, id, draft, own);
      return true;
    },
    onSuccess: (sent, draft) => {
      if (!sent) return;
      for (const kind of draft ? [own] : [true, false])
        client.setQueryData(key(session, id, kind), draft);
    },
  });
}
