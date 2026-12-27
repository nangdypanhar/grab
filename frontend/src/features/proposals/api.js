import { z } from 'zod';
import { AppError, isMock, request } from '@/shared/api/index.js';
import {
  commandSchemas,
  draftSchema,
  proposalSchema,
  submissionSchema,
} from './schema.js';

/* One entry point for each action. In the demo it runs in the browser, live it calls the backend */
const mock = () => import('./mock.js');

function check(schema, value) {
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new AppError(
      'invalid',
      'Something is missing. Check the form and try again',
    );
  return parsed.data;
}

export const listProposals = async (session) =>
  isMock
    ? (await mock()).listProposals(session)
    : request('/proposals', { schema: z.array(proposalSchema) });

/* null: it does not exist, or it belongs to someone else */
export async function getProposal(session, id) {
  if (isMock) return (await mock()).getProposal(session, id);
  try {
    return await request(`/proposals/${encodeURIComponent(id)}`, {
      schema: proposalSchema,
    });
  } catch (error) {
    if (error.code === 'not-found') return null;
    throw error;
  }
}

export async function submitProposal(session, submission) {
  const body = check(submissionSchema, submission);
  if (isMock) return (await mock()).submitProposal(session, body);
  return request('/proposals', {
    method: 'POST',
    body,
    commandId: body.submissionId,
    schema: proposalSchema,
  });
}

/* Every change to a case: questions, answers, messages, offers, decisions, tasks. commandId makes a retry safe */
export async function commitCaseEvent(
  session,
  { proposalId, type, data = {}, commandId },
) {
  const body = check(commandSchemas[type], data);
  if (isMock)
    return (await mock()).commitCaseEvent(session, {
      proposalId,
      type,
      data: body,
      commandId,
    });
  return request(`/proposals/${encodeURIComponent(proposalId)}/events`, {
    method: 'POST',
    body: { type, data: body },
    commandId,
    schema: proposalSchema,
  });
}

export const getDraft = async (session) =>
  isMock
    ? (await mock()).getDraft(session)
    : request('/proposal-draft', { schema: draftSchema });
export const saveDraft = async (session, changes) =>
  isMock
    ? (await mock()).saveDraft(session, changes)
    : request('/proposal-draft', {
        method: 'PATCH',
        body: changes,
        schema: draftSchema,
      });

export async function getTrail(id) {
  if (!isMock) throw new AppError('demo-only', 'This works in the demo only');
  return (await mock()).getTrail(id);
}
