import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '../api.js';

export function useReadState(session) {
  const client = useQueryClient();
  const queryKey = ['notifications', session.accountId];
  const query = useQuery({
    queryKey,
    queryFn: () => api.getReadState(session),
  });
  const mark = useMutation({
    mutationFn: (ids) => api.markRead(session, ids),
    onSuccess: (state) => client.setQueryData(queryKey, state),
  });
  const isUnread = (item) =>
    !!query.data &&
    item.at.slice(0, 10) >= query.data.before &&
    !query.data.ids.includes(item.id);
  return { isUnread, markRead: mark.mutate };
}
