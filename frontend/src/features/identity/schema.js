import { z } from 'zod';

const role = z.enum(['organizer', 'reviewer']);
export const sessionSchema = z.object({
  accountId: z.string(),
  role,
  name: z.string(),
  org: z.string(),
  email: z.string(),
  phone: z.string(),
});
export const peopleSchema = z.array(
  z.object({
    id: z.string(),
    role,
    name: z.string(),
    org: z.string(),
    email: z.string(),
    phone: z.string(),
    status: z.enum(['Active', 'Invited', 'No access']),
    lastActive: z.string(),
  }),
);
