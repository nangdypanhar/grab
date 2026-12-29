import { z } from 'zod';

/* The parts and duties the frontend can draw. A company chooses among them */
export const PRODUCT_KEYS = ['cash', 'ride', 'food', 'express', 'app'] as const;
export const DUTY_KEYS = [
  'logo',
  'social',
  'booth',
  'mc',
  'only',
  'codes',
  'report',
] as const;
export const MAX_VALUE = 1_000_000;

const unique = <T>(items: T[], of: (item: T) => string) =>
  new Set(items.map(of)).size === items.length;
const text = (max: number) => z.string().trim().min(1).max(max);
const money = z.int().min(0).max(MAX_VALUE);
const score = z.int().min(0).max(100);

export const configSchema = z
  .strictObject({
    criteria: z
      .array(
        z.strictObject({
          id: z.string().regex(/^[a-z][a-z0-9-]{1,39}$/),
          name: text(60),
          weight: z.int().positive().max(100),
        }),
      )
      .min(1)
      .max(10)
      .refine((list) => unique(list, (c) => c.id), 'Criterion IDs repeat')
      .refine(
        (list) => list.reduce((total, c) => total + c.weight, 0) === 100,
        'Criterion weights must add up to 100',
      ),
    products: z
      .array(
        z.strictObject({
          key: z.enum(PRODUCT_KEYS),
          name: text(60),
          defaultValue: z.int().positive().max(MAX_VALUE),
          defaultTerms: z.string().max(2000),
        }),
      )
      .min(1)
      .refine((list) => unique(list, (p) => p.key), 'Products repeat'),
    duties: z
      .array(z.strictObject({ key: z.enum(DUTY_KEYS), text: text(200) }))
      .refine((list) => unique(list, (d) => d.key), 'Duties repeat'),
    policy: z.strictObject({
      currency: z.literal('USD'),
      maxValue: z.int().positive().max(MAX_VALUE),
      cash: z.strictObject({
        /* false until someone is named who approves cash */
        sendsEnabled: z.boolean(),
        tiers: z
          .array(
            z
              .strictObject({ minScore: score, maxScore: score, limit: money })
              .refine(
                (t) => t.minScore <= t.maxScore,
                'A tier ends before it starts',
              ),
          )
          .max(20)
          .refine(
            (tiers) =>
              tiers
                .toSorted((a, b) => a.minScore - b.minScore)
                .every((t, i, all) => !i || t.minScore > all[i - 1].maxScore),
            'Policy tiers overlap',
          ),
      }),
    }),
  })
  .refine(
    (c) => c.products.every((p) => p.defaultValue <= c.policy.maxValue),
    'A default value is above the maximum',
  );

export type CompanyConfig = z.infer<typeof configSchema>;
