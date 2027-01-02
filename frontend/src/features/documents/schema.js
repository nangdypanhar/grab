import { z } from 'zod';

export const documentSchema = z.object({
  id: z.string(),
  name: z.string(),
  size: z.number(),
});
