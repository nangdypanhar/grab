/*
 * The one test database and everything the app reads while testing. The destination is
 * checked here, because the setup drops it: only a local database named *_test is accepted,
 * whatever backend/.env says.
 */
const url = new URL(
  process.env.TEST_DATABASE_URL ??
    'postgresql://postgres:1234@localhost:5433/grab_test',
);
if (
  !['localhost', '127.0.0.1'].includes(url.hostname) ||
  !url.pathname.endsWith('_test')
)
  throw new Error(
    'TEST_DATABASE_URL has to be a local database whose name ends in _test',
  );

/* The application connects like a deployment would: restricted, not the table owner */
export const RUNTIME = {
  user: 'grab_test_runtime',
  password: 'test-only-password',
};
const runtime = new URL(url);
runtime.username = RUNTIME.user;
runtime.password = RUNTIME.password;

export const OWNER_URL = url.href;
export const PASSWORD = 'test-only-password';

export const testEnv = {
  NODE_ENV: 'test',
  DB_TARGET: 'local',
  JWT_SECRET: 'test-only-secret',
  DATABASE_URL: url.href,
  DATABASE_RUNTIME_URL: runtime.href,
  PORTALS: 'grab.test=grab,riverlight.test=riverlight',
  RATE_LIMIT: '10000',
  STORAGE_DRIVER: 'local',
  STORAGE_LOCAL_DIR: '.storage/test',
  MAIL_OUTBOX_DIR: '.outbox/test',
  // Nothing listens here: a submission in a test must not reach a running engine and Gemini
  AI_ENGINE_URL: 'http://127.0.0.1:9',
  // The keys in backend/.env are not for tests
  SUPABASE_URL: '',
  SUPABASE_SERVICE_KEY: '',
  COOKIE_SECURE: 'false',
};
