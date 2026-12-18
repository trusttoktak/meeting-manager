import { expect, test as setup } from '@playwright/test';
import { apiAs, listUsers, register, updateUser } from './support/api.ts';
import {
  INTERVIEWER_STATE,
  PHONE_DARK,
  QUOTES_HINT,
  RECRUITER_EMAIL,
  RECRUITER_PHONE_STATE,
  RECRUITER_STATE,
  samplePassword,
  saveRun,
} from './support/env.ts';
import { SPEC_NOTE } from './support/notes.ts';
import { missedLoading } from './support/self-check.ts';
import { step } from './support/step.ts';
import { expectDashboard, logIn, newPassword, openAs } from './support/users.ts';

// First the wait before each picture shows that it finds a page that is still loading, before the first picture of the
// run (SPEC 10): otherwise a picture of a page that loads could stand for a step that passed.
setup.beforeAll(async ({ browser }) => {
  const missed = await missedLoading(browser);
  if (missed.length > 0) throw new Error(`The wait before each picture missed pages that are still loading: ${missed.join('; ')}.`);
});

/**
 * Logs in once for each role and keeps the sessions for the tests. The interviewer is new in each run, so that the
 * meetings of the tests cannot overlap those of the sample data (R8) and the sample data stays as it is.
 */
setup(
  'Setup: log in once as a recruiter and as an interviewer of this run',
  { annotation: { type: SPEC_NOTE, description: 'SPEC 4.1, 4.7, 10' } },
  async ({ page, browser, browserName }) => {
    const runId = Date.now().toString(36).slice(-6);

    await step(page, 'Open the app', 'nginx serves it, as Docker Compose runs it on this machine or in CI, not a dev server (SPEC 10)', async () => {
      const response = await page.goto('/login');
      // The dev server of Vite, or anything else, does not say nginx.
      expect(response?.headers().server ?? 'no Server header', 'The Server header of the app').toMatch(/^nginx\b/);
    });

    await step(page, 'The recruiter of the sample data logs in', 'The dashboard opens: "Upcoming Meetings" (SPEC 4.1, 4.2)', async () => {
      await logIn(page, RECRUITER_EMAIL, samplePassword());
      // A refused password says so at once, instead of as a dashboard that does not come
      const refused = page.getByRole('alert');
      await expect(page.getByRole('heading', { name: 'Upcoming Meetings', exact: true }).or(refused).first()).toBeVisible();
      if (await refused.isVisible()) throw new Error(`The recruiter could not log in: "${await refused.innerText()}". Check E2E_PASSWORD. ${QUOTES_HINT}`);
      await expectDashboard(page);
    });
    await page.context().storageState({ path: RECRUITER_STATE });

    // The path of the recruiter on a phone starts here, with its own login (SPEC 10)
    const phone = await openAs(browser, undefined, PHONE_DARK);
    await step(phone, 'The recruiter logs in on a phone, 360px wide in the dark theme', 'The dashboard opens: "Upcoming Meetings" (SPEC 4.1, 4.8, 10)', async () => {
      await logIn(phone, RECRUITER_EMAIL, samplePassword());
      await expectDashboard(phone);
      await expect(phone.locator('html')).toHaveAttribute('data-theme', 'dark');
    });
    await phone.context().storageState({ path: RECRUITER_PHONE_STATE });
    await phone.context().close();

    const interviewer = {
      name: `e2e-${runId} Interviewer`,
      email: `e2e-${runId}-interviewer@example.com`,
    };
    const password = newPassword();
    const anyone = await apiAs();
    await register(anyone, { ...interviewer, password });
    await anyone.dispose();
    const recruiter = await apiAs(RECRUITER_STATE);
    const account = (await listUsers(recruiter)).find((user) => user.email === interviewer.email);
    if (!account) throw new Error('The new account of the interviewer is not in the list of users.');
    await updateUser(recruiter, account.id, {
      status: 'ACTIVE',
      role: 'INTERVIEWER',
    });
    await recruiter.dispose();

    const other = await openAs(browser);
    await step(
      other,
      'The interviewer of this run, approved through the API, logs in',
      'The dashboard opens: "Upcoming Meetings" (SPEC 4.1, 4.2)',
      async () => {
        await logIn(other, interviewer.email, password);
        await expectDashboard(other);
        await expect(other.getByRole('link', { name: 'Schedule Meeting' })).toHaveCount(0);
      },
    );
    await other.context().storageState({ path: INTERVIEWER_STATE });
    await other.context().close();

    saveRun({
      runId,
      interviewer: { id: account.id, ...interviewer },
      browser: `${browserName} ${browser.version()}`,
    });
  },
);
