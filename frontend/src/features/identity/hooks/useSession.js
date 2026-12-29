import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '../api.js';

export const useSessionQuery = () =>
  useQuery({
    queryKey: ['session'],
    queryFn: api.getSession,
    staleTime: Infinity,
  });

/* A new person never sees what was loaded for the last one */
function useSessionChange(mutationFn) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (session) => {
      client.removeQueries({
        predicate: ({ queryKey }) => queryKey[0] !== 'session',
      });
      client.setQueryData(['session'], session);
    },
  });
}
export const useSignIn = () => useSessionChange(api.signIn);
export const useDemoSignIn = () => useSessionChange(api.signInAsDemo);
export const useSignOut = () => useSessionChange(api.signOut);
export const useCreateAccount = () => useSessionChange(api.createAccount);
export const useAcceptInvitation = () => useSessionChange(api.acceptInvitation);
export const useResetPassword = () =>
  useMutation({ mutationFn: api.resetPassword });
export const usePasswordLink = () =>
  useMutation({ mutationFn: api.requestPasswordLink });

export function useUpdateAccount(session) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (details) => api.updateAccount(session, details),
    onSuccess: (next) => {
      client.setQueryData(['session'], next);
      return client.invalidateQueries({ queryKey: ['people'] });
    },
  });
}

export const usePeople = (session) =>
  useQuery({
    queryKey: ['people', session.accountId],
    queryFn: () => api.listPeople(session),
  });
export function usePeopleAction(session, action) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (details) =>
      ({ invite: api.inviteReviewer, access: api.setAccess })[action](
        session,
        details,
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: ['people'] }),
  });
}
