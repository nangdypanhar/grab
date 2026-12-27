import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '../api.js';

const key = (session, id, own) => [
  'offer-draft',
  session.accountId,
  id,
  own ? 'own' : 'suggested',
];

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
  return useMutation({
    scope: { id: `offer-draft/${id}` },
    mutationFn: (draft) => api.saveDraft(session, id, draft, own),
    onSuccess: (_, draft) => {
      for (const kind of draft ? [own] : [true, false])
        client.setQueryData(key(session, id, kind), draft);
    },
  });
}
