import { defineConfig } from 'vitest/config';
import { testEnv } from './test/support/env.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // One local database, made new for the run, shared by the files one after another
    env: testEnv,
    globalSetup: './test/support/global-setup.ts',
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
