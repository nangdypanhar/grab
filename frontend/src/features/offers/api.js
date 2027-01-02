import { z } from 'zod';
import { isMock, request } from '@/shared/api/index.js';

const mock = () => import('./mock.js');
const draftSchema = z
  .object({
    parts: z.record(
      z.string(),
      z.object({ value: z.number(), terms: z.string() }),
    ),
    duties: z.array(z.string()),
    note: z.string(),
  })
  .nullable();
const catalogSchema = z.object({
  products: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      defaultValue: z.number(),
      defaultTerms: z.string(),
    }),
  ),
  duties: z.array(z.object({ key: z.string(), text: z.string() })),
  policy: z.object({
    maxValue: z.number(),
    cash: z.object({
      sendsEnabled: z.boolean(),
      tiers: z.array(
        z.object({
          minScore: z.number(),
          maxScore: z.number(),
          limit: z.number(),
        }),
      ),
    }),
  }),
});
const path = (id, own) =>
  `/proposals/${encodeURIComponent(id)}/offer-draft${own ? '?kind=own' : ''}`;

/* One entry point for each action. In the demo it runs in the browser, live it calls the backend.
   Sending an offer is a command of the case, see the proposals feature */
export const getDraft = async (session, id, own) =>
  isMock
    ? (await mock()).getDraft(session, id, own)
    : request(path(id, own), { schema: draftSchema });
/* What the company gives and asks for. The demo has this in model.js */
export const getCatalog = async () =>
  request('/company/config', { schema: catalogSchema });
/* null removes every draft of the proposal */
export const saveDraft = async (session, id, draft, own) =>
  isMock
    ? (await mock()).saveDraft(session, id, draft, own)
    : request(
        path(id, draft && own),
        draft ? { method: 'PUT', body: draft } : { method: 'DELETE' },
      );
