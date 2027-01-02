import { z } from 'zod';
import {
  DUTY_KEYS,
  MAX_VALUE,
  PRODUCT_KEYS,
} from '../company-config/config.schema.js';

const note = z.string().max(2000);
const parts = (value: z.ZodNumber) =>
  z.partialRecord(
    z.enum(PRODUCT_KEYS),
    z.strictObject({ value, terms: z.string().max(2000) }),
  );

/** A draft may be half written. */
export const draftSchema = z.strictObject({
  parts: parts(z.int().min(0).max(MAX_VALUE)),
  duties: z.array(z.enum(DUTY_KEYS)).max(DUTY_KEYS.length),
  note,
});

/* Unknown products and amounts are answered by the policy check, with words for the reviewer */
export const sendSchema = z.strictObject({
  terms: z.strictObject({
    parts: z.record(
      z.string().max(30),
      z.strictObject({ value: z.number(), terms: z.string().max(2000) }),
    ),
    duties: z.array(z.string().max(30)).max(30),
    note,
    total: z.number(),
  }),
  expectedStageSeq: z.int().positive(),
});

const offerId = z.uuid();
export const changesSchema = z.strictObject({
  offerId,
  text: z.string().trim().min(1).max(4000),
});
export const acceptSchema = z.strictObject({ offerId });
export const refuseSchema = z.strictObject({
  offerId,
  text: z.string().trim().max(4000),
  // The shared browser check adds an empty list. Organizers give no reason codes
  reasons: z.array(z.string()).max(0).optional(),
});
