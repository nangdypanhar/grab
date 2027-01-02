import { z } from 'zod';

const text = z.string().trim().min(1);
const document = z.object({
  id: z.string(),
  name: z.string(),
  size: z.number(),
});
export const termsSchema = z.object({
  parts: z
    .record(
      z.string(),
      z.object({ value: z.number().int().positive(), terms: z.string() }),
    )
    .refine((parts) => Object.keys(parts).length > 0),
  duties: z.array(z.string()),
  note: z.string(),
  total: z.number().int().positive(),
});

/* What each action needs. The same check runs in the demo and before a live request */
export const commandSchemas = {
  asked: z.object({ questions: z.array(text).min(1), wantsFile: z.boolean() }),
  replied: z.object({
    answers: z.array(text).min(1),
    document: document.nullish(),
  }),
  message: z.object({ text, document: document.nullish() }),
  note: z.object({ text }),
  assign: z.object({}),
  analysis: z.object({
    analysisId: z.string().nullable(),
    score: z.number().min(0).max(100).nullable(),
    documentVersion: z.number(),
    basedOn: z.number(),
  }),
  approval: z.object({ terms: termsSchema, reasons: z.array(text).min(1) }),
  offer: z.union([
    z.object({
      terms: termsSchema,
      /* Live: the history as the reviewer saw it when the terms were checked */
      expectedStageSeq: z.number().int().positive().optional(),
    }),
    z.object({ approvalId: z.string() }),
  ]),
  changes: z.object({ offerId: z.string(), text }),
  accepted: z.object({ offerId: z.string() }),
  declined: z.object({
    offerId: z.string().optional(),
    text: z.string().trim(),
    reasons: z.array(z.string()).default([]),
  }),
  task: z.object({ n: z.number(), done: z.boolean() }),
};

export const submissionSchema = z.object({
  submissionId: z.string(),
  contact: z.object({ name: text, org: text, email: z.email(), phone: text }),
  document,
});

/* The proposal that is not sent yet */
export const draftSchema = z
  .object({
    submissionId: z.string(),
    document: document.nullish(),
    contact: z
      .object({
        name: z.string(),
        org: z.string(),
        email: z.string(),
        phone: z.string(),
      })
      .partial()
      .optional(),
  })
  .nullable();

/* The parts of an answer that the screens rely on */
export const proposalSchema = z.looseObject({
  id: z.string(),
  ref: z.string(),
  ownerId: z.string(),
  name: z.string(),
  org: z.string(),
  contact: z.object({ name: z.string(), email: z.string(), phone: z.string() }),
  date: z.string(),
  stage: z.enum([
    'new',
    'asked',
    'replied',
    'offer',
    'changes',
    'accepted',
    'declined',
  ]),
  submittedAt: z.string(),
  updatedAt: z.string(),
  documentOnly: z.boolean(),
  events: z.array(
    z.looseObject({
      id: z.string(),
      seq: z.number(),
      type: z.string(),
      at: z.string(),
      by: z.enum(['organizer', 'reviewer']),
    }),
  ),
  documents: z.array(
    z.looseObject({
      id: z.string(),
      name: z.string(),
      version: z.number().nullable(),
      at: z.string(),
    }),
  ),
});
