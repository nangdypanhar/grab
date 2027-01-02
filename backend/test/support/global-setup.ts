import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import pg from 'pg';
import { OWNER_URL, RUNTIME, testEnv } from './env.js';

async function on(database: string, statements: string[]) {
  const url = new URL(OWNER_URL);
  url.pathname = `/${database}`;
  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  try {
    for (const statement of statements) await client.query(statement);
  } finally {
    await client.end();
  }
}

const role = (name: string, options: string) => `DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${name}') THEN
    CREATE ROLE ${name} ${options};
  END IF;
END $$`;

/** A new database from the real migrations, on every run. */
export default async function setup() {
  const name = new URL(OWNER_URL).pathname.slice(1);
  await on('postgres', [
    `DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`,
    `CREATE DATABASE "${name}"`,
    // Stand-ins for the roles Supabase gives everything to by default
    role('anon', 'NOLOGIN'),
    role('authenticated', 'NOLOGIN'),
    role(
      RUNTIME.user,
      `LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD '${RUNTIME.password}'`,
    ),
  ]);
  await on(name, [
    'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated',
  ]);
  execSync('npm run migration:run', {
    env: { ...process.env, ...testEnv },
    stdio: 'pipe',
  });
  await on(name, [`GRANT grab_api, grab_worker TO ${RUNTIME.user}`]);
  rmSync('.storage/test', { recursive: true, force: true });
}
