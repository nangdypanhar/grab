import { createHash, randomBytes } from 'node:crypto';

export const newToken = () => randomBytes(32).toString('base64url');
/** Only this is stored: a copy of the database does not hand out sessions or links. */
export const digest = (token: string) =>
  createHash('sha256').update(token).digest('hex');
