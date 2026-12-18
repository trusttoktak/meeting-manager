import { defineConfig } from '@playwright/test';
import { BASE_URL, OUT_DIR, PHONE_DARK, RECRUITER_PHONE_STATE, RECRUITER_STATE, TIMEZONE } from './e2e/support/env.ts';

/**
 * End-to-end tests (SPEC 10): the whole app as Docker Compose runs it, on this machine or in CI. `npm run test:e2e`
 * only, never with `npm test`. From the environment, or from frontend/.env.e2e which git ignores:
 * - E2E_BASE_URL: the app, only on localhost or 127.0.0.1 (http://localhost:8080 when not set)
 * - E2E_PASSWORD: the password of the sample accounts, in quotes in .env.e2e as it has a #
 * - E2E_CHANNEL: optional, such as "chrome" for a browser that is installed already
 * The report and pictures go to test-results/e2e/, and the sessions to test-results/e2e-sessions/, which git ignores.
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: `${OUT_DIR}/artifacts`,
  // One at a time, in the order of the files: the paths share one interviewer, and the results read plainly.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['./e2e/report/excel-reporter.ts']],
  use: {
    baseURL: BASE_URL,
    browserName: 'chromium',
    // Such as "chrome", for a browser that is installed already instead of the Chromium of Playwright
    channel: process.env.E2E_CHANNEL || undefined,
    timezoneId: TIMEZONE,
    locale: 'en-US',
    // A step that cannot find what it looks for fails soon, with its picture, instead of at the timeout of the test.
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure',
    // A picture of each open page as a test fails, before its pages close: the report shows it for a step that ran out
    // of time before it could take its own.
    screenshot: { mode: 'only-on-failure', fullPage: true },
  },
  projects: [
    // No trace where the password of the sample accounts is typed or sent, as CI keeps the traces of a failed run.
    { name: 'setup', testMatch: /auth\.setup\.ts$/, teardown: 'cleanup', use: { trace: 'off' } },
    { name: 'cleanup', testMatch: /cleanup\.teardown\.ts$/, use: { trace: 'off' } },
    {
      name: 'desktop',
      testMatch: /\.spec\.ts$/,
      dependencies: ['setup'],
      // The recruiter, unless a test says whose session it uses
      use: { viewport: { width: 1280, height: 800 }, colorScheme: 'light', storageState: RECRUITER_STATE },
    },
    {
      // The path of the recruiter must also work on a phone (SPEC 10), here in the dark theme.
      name: 'phone-dark',
      testMatch: /new-meeting\.spec\.ts$/,
      dependencies: ['setup'],
      // The session of the login on the phone in the setup
      use: { ...PHONE_DARK, storageState: RECRUITER_PHONE_STATE },
    },
  ],
});
