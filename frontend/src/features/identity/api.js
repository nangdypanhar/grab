import { AppError, isMock, request } from '@/shared/api/index.js';
import { peopleSchema, sessionSchema } from './schema.js';

/* One entry point for each action. In the demo it runs in the browser, live it calls the backend.
   Live, the session comes from a verified cookie: the backend checks access, never this file */
const mock = () => import('./mock.js');

export const getSession = async () => {
  if (isMock) return (await mock()).getSession();
  try {
    return await request('/session', { schema: sessionSchema.nullable() });
  } catch (error) {
    if (error.code === 'not-found') return null;
    throw error;
  }
};
export const signIn = async (details) =>
  isMock
    ? (await mock()).signIn(details)
    : request('/session', {
        method: 'POST',
        body: details,
        schema: sessionSchema,
      });
export const signInAsDemo = async (role) => {
  if (!isMock) throw new AppError('demo-only', 'This works in the demo only');
  return (await mock()).signInAsDemo(role);
};
export const signOut = async () =>
  isMock ? (await mock()).signOut() : request('/session', { method: 'DELETE' });
export const createAccount = async (details) =>
  isMock
    ? (await mock()).createAccount(details)
    : request('/accounts', {
        method: 'POST',
        body: details,
        schema: sessionSchema,
      });
/* The demo sends no email: the answer is the same for every address */
export const requestPasswordLink = async (email) =>
  isMock
    ? null
    : request('/password-links', { method: 'POST', body: { email } });
/* The two links that the backend mails. The demo sends no mail, so it has no screens for them */
export const resetPassword = async (details) =>
  request('/password-resets', { method: 'POST', body: details });
export const acceptInvitation = async (details) =>
  request('/invitations/accept', {
    method: 'POST',
    body: details,
    schema: sessionSchema,
  });
export const updateAccount = async (session, details) =>
  isMock
    ? (await mock()).updateAccount(session, details)
    : request('/account', {
        method: 'PATCH',
        body: details,
        schema: sessionSchema,
      });
export const listPeople = async (session) =>
  isMock
    ? (await mock()).listPeople(session)
    : request('/people', { schema: peopleSchema });
export const inviteReviewer = async (session, details) =>
  isMock
    ? (await mock()).inviteReviewer(session, details)
    : request('/people/invitations', { method: 'POST', body: details });
export const setAccess = async (session, change) =>
  isMock
    ? (await mock()).setAccess(session, change)
    : request(`/people/${change.accountId}/access`, {
        method: 'PUT',
        body: { allowed: change.allowed },
      });
