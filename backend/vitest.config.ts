import { defineConfig } from 'vitest/config';
import { getTestDatabaseUrl } from './tests/helpers/test-database-url.js';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: './tests/global-setup.ts',
    // Every file shares one real database, so files must not run at the same time.
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: getTestDatabaseUrl(),
      JWT_SECRET: 'test-only-secret-that-is-long-enough',
      SEED_USER_PASSWORD: 'Test-only#2026',
      COOKIE_SECURE: 'true',
      TRUST_PROXY: '0',
    },
  },
});
