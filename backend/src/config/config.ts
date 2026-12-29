import { resolve } from 'node:path';

// Local defaults only. Production must name its own portals and storage.
const DEV_PORTALS = [
  'localhost:5173=grab',
  'localhost:4173=grab',
  'localhost:3000=grab',
  'localhost:3001=grab',
  'riverlight.localhost:5173=riverlight',
  'riverlight.localhost:4173=riverlight',
].join(',');

const S3_KEYS = [
  'S3_ENDPOINT',
  'S3_REGION',
  'S3_BUCKET',
  'S3_ACCESS_KEY_ID',
  'S3_SECRET_ACCESS_KEY',
] as const;

function required(env: NodeJS.ProcessEnv, names: readonly string[]) {
  const missing = names.filter((name) => !env[name]);
  if (missing.length)
    throw new Error(`Missing settings: ${missing.join(', ')}`);
}

function storage(env: NodeJS.ProcessEnv, production: boolean) {
  if (production) required(env, ['STORAGE_DRIVER']);
  const driver = env.STORAGE_DRIVER || 'local';
  if (driver === 'local')
    return {
      driver: 'local' as const,
      root: resolve(env.STORAGE_LOCAL_DIR || '.storage'),
    };
  if (driver !== 's3') throw new Error('STORAGE_DRIVER is "local" or "s3"');
  required(env, S3_KEYS);
  return {
    driver: 's3' as const,
    endpoint: env.S3_ENDPOINT!,
    region: env.S3_REGION!,
    bucket: env.S3_BUCKET!,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID!,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
    },
  };
}

/** "host:port=company-slug", comma separated. The Host of a request picks the workspace. */
function portals(value: string) {
  return new Map(
    value
      .split(',')
      .map((pair) => pair.trim())
      .filter(Boolean)
      .map((pair) => {
        const [host, slug] = pair.split('=').map((part) => part.trim());
        if (!host || !slug) throw new Error('PORTALS is "host=slug,host=slug"');
        return [host.toLowerCase(), slug] as const;
      }),
  );
}

export function appConfig(env: NodeJS.ProcessEnv = process.env) {
  const production = env.NODE_ENV === 'production';
  if (production) required(env, ['PORTALS']);
  return {
    production,
    port: Number(env.PORT || 3000),
    portals: portals(env.PORTALS || DEV_PORTALS),
    // Number of reverse proxies in front of the API. 0: forwarded headers are ignored.
    trustProxy: Number(env.TRUST_PROXY || 0),
    secureCookie: env.COOKIE_SECURE ? env.COOKIE_SECURE === 'true' : production,
    sessionHours: Number(env.SESSION_TTL_HOURS || 12),
    rateLimit: Number(env.RATE_LIMIT || 10),
    // Where account mail is written in development. Production has no mail provider yet.
    mailOutbox: production ? null : resolve(env.MAIL_OUTBOX_DIR || '.outbox'),
    storage: storage(env, production),
  };
}

export type AppConfig = ReturnType<typeof appConfig>;
export const APP_CONFIG = Symbol('APP_CONFIG');
