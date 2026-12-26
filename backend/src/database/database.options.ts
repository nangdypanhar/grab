import type { DataSourceOptions } from 'typeorm';

// DATABASE_URL wins; the separate DB_* values are the alternative.
function connection() {
  const { DATABASE_URL, DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_NAME } =
    process.env;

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
export function databaseOptions() {
  const options = connection();
  const isSupabase = /\.supabase\.(com|co)$/.test(options.host);

  return {
    type: 'postgres',
    ...options,
    // Encrypted, but the server certificate is not verified. For production, pass Supabase's CA as `ca`.
    ssl: isSupabase ? { rejectUnauthorized: false } : false,
    synchronize: false,
  } satisfies DataSourceOptions;
}
