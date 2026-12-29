import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import * as bcrypt from 'bcrypt';

// OWASP scrypt setting: N=2^15, r=8, p=3
const N = 32768;
const R = 8;
const P = 3;

const derive = (
  password: string,
  salt: Buffer,
  n: number,
  r: number,
  p: number,
) =>
  new Promise<Buffer>((done, fail) =>
    scrypt(
      password.normalize('NFKC'),
      salt,
      32,
      { N: n, r, p, maxmem: 128 * n * r * 2 },
      (error, key) => (error ? fail(error) : done(key)),
    ),
  );

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P);
  return [
    'scrypt',
    N,
    R,
    P,
    salt.toString('base64'),
    key.toString('base64'),
  ].join('$');
}

let dummy: Promise<string> | undefined;

/** stored: null for an unknown email. The work is done anyway, so timing tells nothing. */
export async function verifyPassword(password: string, stored: string | null) {
  // Accounts made through /api/v1/auth/register have a bcrypt hash
  if (stored?.startsWith('$2')) return bcrypt.compare(password, stored);
  const hash = stored ?? (await (dummy ??= hashPassword('no such account')));
  const [, n, r, p, salt, key] = hash.split('$');
  const expected = Buffer.from(key, 'base64');
  const actual = await derive(
    password,
    Buffer.from(salt, 'base64'),
    Number(n),
    Number(r),
    Number(p),
  );
  return (
    stored !== null &&
    actual.length === expected.length &&
    timingSafeEqual(actual, expected)
  );
}
