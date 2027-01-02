import { z } from 'zod';
import { isMock, request } from '@/shared/api/index.js';

const mock = () => import('./mock.js');
const schema = z.object({ ids: z.array(z.string()), before: z.string() });

/* One entry point for each action. The entries come from the cases, this only keeps what was read */
export const getReadState = async (session) =>
  isMock
    ? (await mock()).getReadState(session)
    : request('/notifications/read', { schema });
export const markRead = async (session, ids) =>
  isMock
    ? (await mock()).markRead(session, ids)
    : request('/notifications/read', { method: 'POST', body: { ids }, schema });
