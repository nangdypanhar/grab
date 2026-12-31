/*
 * The API for the live browser suite (frontend/playwright.live.config.js): a new local database
 * from the real migrations, seeded, then the built server on it with a restricted login.
 * Run it from backend/ after `npm run build`.
 */
import { execFileSync, spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import pg from 'pg';

const url = new URL(
  process.env.LIVE_DATABASE_URL ??
    'postgresql://postgres:1234@localhost:5433/grab_live',
);
// This script drops the database it is given, whatever backend/.env says
if (
  !['localhost', '127.0.0.1'].includes(url.hostname) ||
  !url.pathname.endsWith('_live')
)
  throw new Error(
    'LIVE_DATABASE_URL has to be a local database whose name ends in _live',
  );
const name = url.pathname.slice(1);
const login = { user: 'grab_live_runtime', password: 'live-only-password' };
const runtime = new URL(url);
runtime.username = login.user;
runtime.password = login.password;

async function on(database, statements) {
  const target = new URL(url);
  target.pathname = `/${database}`;
  const client = new pg.Client({ connectionString: target.href });
  await client.connect();
  try {
    for (const statement of statements) await client.query(statement);
  } finally {
    await client.end();
  }
}

const env = {
  ...process.env,
  // Nothing listens here: a submission in a test must not reach a running engine and Gemini
  AI_ENGINE_URL: 'http://127.0.0.1:9',
  // The keys in backend/.env are not for tests
  SUPABASE_URL: '',
  SUPABASE_SERVICE_KEY: '',
  NODE_ENV: 'test',
  DB_TARGET: 'local',
  JWT_SECRET: 'live-only-secret',
  PORT: '3101',
  DATABASE_URL: url.href,
  DATABASE_RUNTIME_URL: runtime.href,
  PORTALS: 'localhost:4175=grab,riverlight.localhost:4175=riverlight',
  RATE_LIMIT: '1000',
  STORAGE_DRIVER: 'local',
  STORAGE_LOCAL_DIR: '.storage/live',
  MAIL_OUTBOX_DIR: '.outbox/live',
  COOKIE_SECURE: 'false',
  SEED_PASSWORD: 'live-only-password',
};

await on('postgres', [
  `DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`,
  `CREATE DATABASE "${name}"`,
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${login.user}') THEN
       CREATE ROLE ${login.user} LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD '${login.password}';
     END IF;
   END $$`,
]);
for (const args of [
  [
    'node_modules/typeorm/cli.js',
    'migration:run',
    '-d',
    'dist/database/data-source.js',
  ],
  ['dist/cli/seed.js'],
])
  execFileSync(process.execPath, args, { env, stdio: 'pipe' });
await on(name, [`GRANT grab_api TO ${login.user}`]);
for (const directory of ['.storage/live', '.outbox/live'])
  rmSync(directory, { recursive: true, force: true });

const server = spawn(process.execPath, ['dist/main.js'], {
  env,
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => server.kill(signal));
server.on('exit', (code) => process.exit(code ?? 0));
