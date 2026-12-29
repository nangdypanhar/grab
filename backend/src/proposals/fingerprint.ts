import { createHash } from 'node:crypto';

const sorted = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(sorted)
    : value && typeof value === 'object'
      ? Object.fromEntries(
          Object.entries(value)
            .sort(([a], [b]) => (a < b ? -1 : 1))
            .map(([key, item]) => [key, sorted(item)]),
        )
      : value;

/** The same request gives the same text, whatever the order of its keys. */
export const fingerprint = (request: unknown) =>
  createHash('sha256')
    .update(JSON.stringify(sorted(request)))
    .digest('hex');
