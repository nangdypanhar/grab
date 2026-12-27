import { z } from 'zod';

const claims = z.array(z.object({ claim: z.string(), evidence: z.string() }));
export const analysisSchema = z.object({
  id: z.string(),
  score: z.number().min(0).max(100),
  action: z.enum(['offer', 'counter', 'decline']),
  verdict: z.string(),
  reasons: claims,
  risks: claims,
  criteria: z
    .array(
      z.object({
        points: z.number().nullable(),
        why: z.string(),
        evidence: z.array(z.string()),
        gap: z.string(),
        assumption: z.string(),
      }),
    )
    .length(4),
  suggestedOffer: z.object({
    parts: z.record(
      z.string(),
      z.object({ value: z.number(), terms: z.string() }),
    ),
    duties: z.array(z.string()),
    note: z.string(),
  }),
  assumption: z.string(),
  requests: z.array(z.object({ request: z.string(), answer: z.string() })),
  askFor: z.array(z.string()),
  evidence: z.record(
    z.string(),
    z.object({
      text: z.string(),
      page: z.number(),
      version: z.number().optional(),
    }),
  ),
});
/* What a run gives back for the record of the case */
export const runSchema = z.object({
  analysisId: z.string().nullable(),
  score: z.number().min(0).max(100).nullable(),
});
