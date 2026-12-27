import { z } from 'zod';
import { isMock, request } from '@/shared/api/index.js';

const mock = () => import('./mock.js');
const draftSchema = z
  .object({
    askedId: z.string(),
    answers: z.array(z.string()),
    document: z
      .object({ id: z.string(), name: z.string(), size: z.number() })
      .nullish(),
    savedAt: z.string(),
  })
  .nullable();
const path = (id) => `/proposals/${encodeURIComponent(id)}/answer-draft`;

/* One entry point for each action. In the demo it runs in the browser, live it calls the backend.
   Sent questions, answers, messages and notes are commands of the case, see the proposals feature */
export const getAnswerDraft = async (session, id) =>
  isMock
    ? (await mock()).getAnswerDraft(session, id)
    : request(path(id), { schema: draftSchema });
/* changes: { askedId, answers } or { askedId, document }. null removes the draft */
export const saveAnswerDraft = async (session, id, changes) =>
  isMock
    ? (await mock()).saveAnswerDraft(session, id, changes)
    : request(
        path(id),
        changes
          ? { method: 'PATCH', body: changes, schema: draftSchema }
          : { method: 'DELETE' },
      );
