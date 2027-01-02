import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '../api.js';

const key = (session, ...rest) => ['proposals', session?.accountId, ...rest];

export const useProposals = (session) =>
  useQuery({
    queryKey: key(session, 'list'),
    queryFn: () => api.listProposals(session),
  });
export const useProposal = (session, id) =>
  useQuery({
    queryKey: key(session, 'case', id),
    queryFn: () => api.getProposal(session, id),
  });
export const useTrail = (id) =>
  useQuery({
    queryKey: ['proposals', 'trail', id],
    queryFn: () => api.getTrail(id),
  });

/* Adds one entry to a case. mutate({ type, data }). The same action in a double click or a retry keeps its id,
   so it is stored once. The queue, the case and the notifications read the new state before the promise resolves */
export function useCaseCommand(session, proposalId) {
  const client = useQueryClient();
  const open = useRef(new Map());
  return useMutation({
    mutationFn: async ({ type, data }) => {
      const same = JSON.stringify([type, data]);
      if (!open.current.has(same)) open.current.set(same, crypto.randomUUID());
      const result = await api.commitCaseEvent(session, {
        proposalId,
        type,
        data,
        commandId: open.current.get(same),
      });
      setTimeout(() => open.current.delete(same));
      return result;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['proposals'] }),
  });
}

export const useDraft = (session) =>
  useQuery({
    queryKey: key(session, 'draft'),
    queryFn: () => api.getDraft(session),
    staleTime: 0,
  });
export function useSaveDraft(session) {
  const client = useQueryClient();
  const newestContact = useRef(null);
  return useMutation({
    /* The saves run one after another, so an older one never wins */
    scope: { id: 'proposal-draft' },
    onMutate: ({ contact }) => {
      if (contact) newestContact.current = contact;
    },
    /* A newer contact replaces the whole of an older one, so the older one is not sent. A save
       that changes the document always is */
    mutationFn: async (changes) =>
      'document' in changes || changes.contact === newestContact.current
        ? api.saveDraft(session, changes)
        : undefined,
    onSuccess: (draft) => client.setQueryData(key(session, 'draft'), draft),
  });
}
export function useSubmitProposal(session) {
  const client = useQueryClient();
  return useMutation({
    /* It waits for the draft saves that are still on their way */
    scope: { id: 'proposal-draft' },
    mutationFn: (submission) => api.submitProposal(session, submission),
    onSuccess: () => client.invalidateQueries({ queryKey: ['proposals'] }),
  });
}
