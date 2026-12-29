import { z } from 'zod';

const field = (max: number) => z.string().max(max);
const needed = (max: number) => z.string().trim().min(1).max(max);

const documentRef = z.strictObject({
  id: z.uuid(),
  name: z.string().max(255),
  size: z.int().positive(),
});

export const draftPatchSchema = z.strictObject({
  contact: z
    .strictObject({
      name: field(80),
      org: field(100),
      email: field(254),
      phone: field(40),
    })
    .partial()
    .optional(),
  /* Left out: keep the file. null: detach it */
  document: documentRef.nullable().optional(),
});

export const submissionSchema = z.strictObject({
  submissionId: z.uuid(),
  contact: z.strictObject({
    name: needed(80),
    org: needed(100),
    email: z.string().trim().max(254).pipe(z.email()),
    phone: needed(40),
  }),
  document: documentRef,
});

export const commandSchema = z.strictObject({
  type: z.string().max(30),
  data: z.record(z.string(), z.unknown()).default({}),
});
