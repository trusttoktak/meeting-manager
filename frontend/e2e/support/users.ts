import { expect, test, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { BASE_URL, TIMEZONE } from './env.ts';

/** A password of an account that only this run knows, which meets every rule of SPEC 4.6. Never written down. */
export const newPassword = () => `E2e!${randomBytes(4).toString('hex')}Q7`;

/** Another person at the same time, in a browser of their own with the window and theme of the project, or others */
export async function openAs(
  browser: Browser,
  storageState?: string,
  { viewport, colorScheme }: Pick<BrowserContextOptions, 'viewport' | 'colorScheme'> = test.info().project.use,
) {
  const context = await browser.newContext({
    baseURL: BASE_URL,
    timezoneId: TIMEZONE,
    locale: 'en-US',
    viewport,
    colorScheme,
    storageState,
  });
  return context.newPage();
}

/** Fills in the login form and sends it, from wherever the page is */
export async function logIn(page: Page, email: string, password: string) {
  if (!new URL(page.url(), BASE_URL).pathname.startsWith('/login')) await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  // By role: antd puts a hidden "*" in the label of a required field, which getByLabel counts.
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
}

/** The dashboard as it opens after a login (SPEC 4.2) */
export const expectDashboard = (page: Page) => expect(page.getByRole('heading', { name: 'Upcoming Meetings', exact: true })).toBeVisible();
