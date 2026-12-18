import { expect, test } from '@playwright/test';
import { readRun, RECRUITER_STATE } from './support/env.ts';
import { ROLE_NOTE, SPEC_NOTE } from './support/notes.ts';
import { step } from './support/step.ts';
import { expectDashboard, logIn, newPassword, openAs } from './support/users.ts';

// The applicant has no session.
test.use({ storageState: { cookies: [], origins: [] } });

test(
  'E2E-1: sign up, get approved by a recruiter, then log in',
  {
    annotation: [
      { type: ROLE_NOTE, description: 'Applicant, Recruiter' },
      { type: SPEC_NOTE, description: 'SPEC 10 path 1; 4.1, 4.6, 4.7, R10' },
    ],
  },
  async ({ page, browser }) => {
    const { runId } = readRun();
    const name = `e2e-${runId} Applicant`;
    const email = `e2e-${runId}-applicant@example.com`;
    const password = newPassword();

    await step(
      page,
      'Open Sign Up and fill in the name, a new email and a password that meets every rule',
      'Every rule of the password is marked "Met" (SPEC 4.6)',
      async () => {
        await page.goto('/signup');
        await expect(page.getByRole('heading', { name: 'Create your account', exact: true })).toBeVisible();
        await page.getByRole('textbox', { name: 'Name' }).fill(name);
        await page.getByRole('textbox', { name: 'Email' }).fill(email);
        await page.getByRole('textbox', { name: 'Password', exact: true }).fill(password);
        await page.getByRole('textbox', { name: 'Confirm Password', exact: true }).fill(password);
        const rules = page.getByRole('list', { name: 'Password rules' });
        await expect(rules.getByRole('img', { name: 'Met', exact: true })).not.toHaveCount(0);
        await expect(rules.getByRole('img', { name: 'Not met', exact: true })).toHaveCount(0);
      },
    );

    await step(
      page,
      'Press Sign Up',
      '"Waiting for approval" in place of the form, on the same address, with "Back to Login" (SPEC 4.6)',
      async () => {
        await page.getByRole('button', { name: 'Sign Up', exact: true }).click();
        await expect(page.getByRole('heading', { name: 'Waiting for approval', exact: true })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Back to Login' })).toBeVisible();
        // In place of the form: it is gone
        await expect(page.getByRole('button', { name: 'Sign Up', exact: true })).toHaveCount(0);
        await expect(page.getByRole('textbox', { name: 'Email' })).toHaveCount(0);
        expect(new URL(page.url()).pathname).toBe('/signup');
      },
    );

    await step(
      page,
      'Press Back to Login and log in before anyone approves the account',
      '"Your account is waiting for approval." and no login (R10)',
      async () => {
        await page.getByRole('link', { name: 'Back to Login' }).click();
        await expect(page).toHaveURL(/\/login$/);
        await logIn(page, email, password);
        await expect(page.getByText('Your account is waiting for approval.')).toBeVisible();
        await expect(page).toHaveURL(/\/login$/);
      },
    );

    const recruiter = await openAs(browser, RECRUITER_STATE);
    const waiting = recruiter.getByRole('region', {
      name: /^Waiting for approval \(\d+\)$/,
    });
    const applicant = waiting.getByRole('listitem').filter({ hasText: email });

    await step(
      recruiter,
      'The recruiter opens Team',
      'The new account is in "Waiting for approval", with the role Interviewer ready (SPEC 4.7)',
      async () => {
        await recruiter.goto('/team');
        await expect(waiting).toBeVisible();
        await expect(applicant).toBeVisible();
        await expect(applicant.getByRole('combobox', { name: `Role of ${name}` })).toBeVisible();
        await expect(applicant.getByTitle('Interviewer')).toBeVisible();
      },
    );

    await step(recruiter, 'The recruiter presses Approve', '"Account approved", and the account moves to Members (SPEC 4.7)', async () => {
      await applicant.getByRole('button', { name: `Approve ${name}` }).click();
      await expect(recruiter.getByText('Account approved')).toBeVisible();
      await expect(applicant).toHaveCount(0);
      const members = recruiter.getByRole('region', { name: 'Members' });
      await expect(members.getByText(email)).toBeVisible();
      await expect(members.getByRole('button', { name: `Disable ${name}` })).toBeVisible();
    });
    await recruiter.context().close();

    await step(
      page,
      'The new interviewer logs in again',
      'The dashboard opens with their name, without Schedule Meeting and Team (SPEC 4.2, 5)',
      async () => {
        await logIn(page, email, password);
        await expectDashboard(page);
        await expect(page.getByText(name).first()).toBeVisible();
        await expect(page.getByRole('link', { name: 'Schedule Meeting' })).toHaveCount(0);
        await expect(page.getByRole('link', { name: /^Team/ })).toHaveCount(0);
      },
    );
  },
);
