import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase.js';

export function useProposalRealtime(proposalId) {
  const client = useQueryClient();
  useEffect(() => {
    if (!supabase || !proposalId) return;
    const channel = supabase.channel(`proposal:${proposalId}`);
    channel
      .on('broadcast', { event: 'event' }, () => {
        client.invalidateQueries({
          predicate: (query) =>
            query.queryKey[0] === 'proposals' &&
            (query.queryKey.includes(proposalId) ||
              query.queryKey.includes('list')),
        });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [proposalId, client]);
}
