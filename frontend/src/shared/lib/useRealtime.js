import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isMock } from '../api/index.js';
import { supabase } from './supabase.js';

/* Without a live connection, an open case is read again this often */
const POLL_MS = 10_000;

/* Reads the case again when the server says that it changed.
   Returns the connection: 'off' (no keys), 'connecting', 'live' or 'failed'. It reconnects by itself */
export function useProposalRealtime(proposalId) {
  const client = useQueryClient();
  const [connection, setConnection] = useState(supabase ? 'connecting' : 'off');
  const refresh = useCallback(
    () =>
      client.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === 'proposals' &&
          (query.queryKey.includes(proposalId) ||
            query.queryKey.includes('list')),
      }),
    [client, proposalId],
  );
  useEffect(() => {
    if (isMock || !proposalId || !['off', 'failed'].includes(connection))
      return;
    const timer = setInterval(() => !document.hidden && refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [connection, proposalId, refresh]);
  useEffect(() => {
    if (!supabase || !proposalId) return;
    let left = false;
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
  }, [proposalId, refresh]);
  return connection;
}
