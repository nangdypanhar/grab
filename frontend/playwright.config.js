import { defineConfig } from '@playwright/test';

/* The tests run against the production build, on their own port */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: 'http://localhost:4174',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4174 --strictPort',
    env: { VITE_DATA_MODE: 'mock' },
    url: 'http://localhost:4174',
    reuseExistingServer: false,
  },
});
