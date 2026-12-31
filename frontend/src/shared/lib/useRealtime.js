import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase.js';

/* Reads the case again when the server says that it changed.
   Returns the connection: 'off' (no keys), 'connecting', 'live' or 'failed'. It reconnects by itself */
export function useProposalRealtime(proposalId) {
  const client = useQueryClient();
  const [connection, setConnection] = useState(supabase ? 'connecting' : 'off');
  useEffect(() => {
    if (!supabase || !proposalId) return;
    let left = false;
    const refresh = () =>
      client.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === 'proposals' &&
          (query.queryKey.includes(proposalId) ||
            query.queryKey.includes('list')),
      });
    const channel = supabase
      .channel(`proposal:${proposalId}`)
      .on('broadcast', { event: 'event' }, refresh)
      .subscribe((status) => {
        if (left) return;
        setConnection(status === 'SUBSCRIBED' ? 'live' : 'failed');
        /* Something may have changed while there was no connection */
        if (status === 'SUBSCRIBED') refresh();
      });
    return () => {
      left = true;
      supabase.removeChannel(channel);
    };
  }, [proposalId, client]);
  return connection;
}
