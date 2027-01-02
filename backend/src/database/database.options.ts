import type { DataSourceOptions } from 'typeorm';
import { SnakeNaming } from './snake-naming.js';

// The development switch. DB_TARGET=supabase takes SUPABASE_DATABASE_URL, anything else stays as it is.
function ownerUrl() {
  const target = process.env.DB_TARGET || 'local';
  if (target === 'local') return process.env.DATABASE_URL;
  if (target !== 'supabase')
    throw new Error('DB_TARGET is "local" or "supabase"');
  const url = process.env.SUPABASE_DATABASE_URL;
  if (!url) throw new Error('DB_TARGET=supabase needs SUPABASE_DATABASE_URL');
  return url;
}

// DATABASE_URL wins; the separate DB_* values are the alternative.
function connection(url?: string) {
  const { DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_NAME } = process.env;
  const DATABASE_URL = url || ownerUrl();

  if (DATABASE_URL) {
    return { url: DATABASE_URL, host: new URL(DATABASE_URL).hostname };
  }
  if (!DB_HOST) {
    throw new Error('Set DATABASE_URL or the DB_* values in backend/.env');
  }
  return {
    host: DB_HOST,
    port: Number(DB_PORT ?? 5432),
    username: DB_USERNAME,
    password: DB_PASSWORD,
    database: DB_NAME,
  };
}

// Shared by the Nest app and the TypeORM CLI so both always use the same database.
// url: a restricted login for the API or the worker, when one is configured.
export function databaseOptions(url?: string) {
  const options = connection(url);
  const isSupabase = /\.supabase\.(com|co)$/.test(options.host);

  return {
    type: 'postgres',
    ...options,
    // Encrypted, but the server certificate is not verified. For production, pass Supabase's CA as `ca`.
    ssl: isSupabase ? { rejectUnauthorized: false } : false,
    synchronize: false,
    // A new connection to a database far away takes many round trips, so quiet ones stay open
    extra: { max: 10, min: 4, idleTimeoutMillis: 600_000, keepAlive: true },
    // gen_random_uuid() is built in, so restricted roles need no extension schema
    uuidExtension: 'pgcrypto' as const,
    installExtensions: false,
    namingStrategy: new SnakeNaming(),
  } satisfies DataSourceOptions;
}
