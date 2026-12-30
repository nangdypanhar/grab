import { defineConfig } from '@playwright/test';

/* The real API, database and file storage, on their own ports. Needs the local database
   (npm run db:up in backend/). Nothing here reads or changes a hosted database */
export default defineConfig({
  testDir: 'tests/live',
  /* One database for all of them */
  workers: 1,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4175',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm run build && node test/live-server.mjs',
      cwd: '../backend',
      url: 'http://localhost:3101/api/v1/health',
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      command: 'npm run build && npm run preview -- --port 4175 --strictPort',
      env: {
        VITE_DATA_MODE: 'live',
        VITE_API_URL: '/api/v1',
        API_PROXY_TARGET: 'http://localhost:3101',
      },
      url: 'http://localhost:4175',
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
