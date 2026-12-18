import { expect, test, type Page } from '@playwright/test';
import type { Meeting } from '../src/api/types';
import { apiAs, getCandidate, listMeetings } from './support/api.ts';
import { watchErrors } from './support/console.ts';
import { measureContrast, overflowOf } from './support/contrast.ts';
import { RECRUITER_STATE } from './support/env.ts';
import {
  LAYOUT_NOTE,
  LAYOUT_THEMES,
  LAYOUT_WIDTHS,
  PAGE_NOTE,
  ROLE_NOTE,
  SIZES_NOTE,
  SPEC_NOTE,
  type LayoutNote,
} from './support/notes.ts';
import { pictureOnceLoaded, waitForLoaded } from './support/loading.ts';
import { missedFaults } from './support/self-check.ts';
import { shotPath, takeShot } from './support/step.ts';

/**
 * Every page at 360, 768 and 1280px in both themes (SPEC 10): nothing that scrolls sideways, every text that can be
 * seen at 4.5:1 or more with what is behind it (SPEC 4), placeholders too, and no error in the console. A control that
 * is disabled does not count (WCAG 2.2, 1.4.3). Every size is measured, and has its row and picture, before the test
 * fails.
 */

const MINIMUM = 4.5;
/** Six sizes, each of which may wait for a heading that does not come */
const LAYOUT_TIMEOUT = 4 * 60_000;

// First the checks show that they find faults that are known: otherwise every page would pass.
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  try {
    const missed = await missedFaults(page);
    if (missed.length > 0) throw new Error(`The layout checks missed faults that are known: ${missed.join('; ')}.`);
  } finally {
    await page.close();
  }
});

/** A meeting of the sample data that is still to come, for the pages of a meeting and of a candidate */
let sample: Meeting;
/** A meeting of the sample data that ended and has feedback, for the gray cards of History and their feedback (SPEC 4.4) */
let past: Meeting;

interface Case {
  id: string;
  page: string;
  path: () => string;
  heading: () => string;
  /** What the user does once the page is there, such as choosing a tab */
  then?: (page: Page) => Promise<void>;
}

async function check(page: Page, { page: name, path, heading, then }: Case) {
  test.setTimeout(LAYOUT_TIMEOUT);
  // Each size gets the errors from its own start, such as a request that failed while the page opened.
  const takeErrors = watchErrors(page);
  // A size where the page does not open still leaves its row and picture, and the next size is measured.
  const failures: unknown[] = [];
  for (const theme of LAYOUT_THEMES) {
    for (const width of LAYOUT_WIDTHS) {
      await test
        .step(`${name} at ${width}px, ${theme}`, async () => {
          const shot = shotPath(`${name} ${width} ${theme}`);
          const note: LayoutNote = { page: name, width, theme, overflow: 0, checked: 0, lowest: null, low: [], unmeasured: [], consoleErrors: [], shot };
          try {
            // Measured and pictured once the page has finished loading, or the size fails (SPEC 10). A size that fails
            // gets its picture at once.
            await pictureOnceLoaded(
              page,
              async () => {
                await page.setViewportSize({ width, height: 800 });
                await page.emulateMedia({ colorScheme: theme });
                await page.goto(path());
                await expect(page.getByRole('heading', { name: heading(), exact: true })).toBeVisible();
                // The theme that the app took, which a theme chosen earlier could override
                await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
                if (then) {
                  await waitForLoaded(page);
                  await then(page);
                }
              },
              async () => {
                await takeShot(page, shot);
              },
              {
                measure: async () => {
                  // antd fades things in, and a text halfway there reads lighter than it is.
                  await page.waitForTimeout(400);
                  note.overflow = await page.evaluate(overflowOf);
                  const contrast = await page.evaluate(measureContrast, MINIMUM);
                  note.checked = contrast.checked;
                  note.lowest = contrast.lowest;
                  note.low = contrast.low.map((low) => `"${low.text}" ${low.ratio}:1, ${low.color} on ${low.background}`);
                  note.unmeasured = contrast.unmeasured;
                },
              },
            );
          } catch (error) {
            note.error = error instanceof Error ? error.message : String(error);
            throw error;
          } finally {
            note.consoleErrors = takeErrors();
            test.info().annotations.push({ type: LAYOUT_NOTE, description: JSON.stringify(note) });
          }
          expect.soft(note.overflow, `${name} at ${width}px, ${theme}: pixels that scroll sideways`).toBe(0);
          expect.soft(note.consoleErrors, `${name} at ${width}px, ${theme}: errors in the console`).toEqual([]);
          expect.soft(note.low, `${name} at ${width}px, ${theme}: texts below ${MINIMUM}:1`).toEqual([]);
          expect.soft(note.checked, `${name} at ${width}px, ${theme}: texts measured`).toBeGreaterThan(0);
        })
        .catch((error: unknown) => failures.push(error));
    }
  }
  if (failures.length > 0) throw failures[0];
}

const annotation = (role: string, page: string) => [
  { type: ROLE_NOTE, description: role },
  { type: PAGE_NOTE, description: page },
  {
    type: SPEC_NOTE,
    description: 'SPEC 10 responsive and themes; 4 (contrast), 4.2 and 4.4 (History), 4.8; no error in the console (SPEC 8, /auth/me)',
  },
  { type: SIZES_NOTE, description: '360, 768 and 1280px; light and dark' },
];

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const cases: Case[] = [
    {
      id: 'E2E-4.1',
      page: 'Login',
      path: () => '/login',
      heading: () => 'Candidate Meeting Scheduler',
    },
    {
      id: 'E2E-4.2',
      page: 'Sign Up',
      path: () => '/signup',
      heading: () => 'Create your account',
    },
  ];
  for (const item of cases) {
    test(`${item.id}: ${item.page} at every width in both themes`, { annotation: annotation('Signed out', item.page) }, async ({ page }) => check(page, item));
  }
});

test.describe('as a recruiter', () => {
  test.use({ storageState: RECRUITER_STATE });

  test.beforeAll(async () => {
    const api = await apiAs(RECRUITER_STATE);
    const ofSampleData = (meeting: Meeting) => !meeting.candidate.email.startsWith('e2e-');
    const found = (await listMeetings(api, 'upcoming')).find(ofSampleData);
    // Not a meeting that was cancelled: one that took place, with the feedback on its card
    let ended: Meeting | undefined;
    for (const meeting of (await listMeetings(api, 'history')).filter((item) => ofSampleData(item) && item.status !== 'CANCELLED')) {
      const { history } = await getCandidate(api, meeting.candidate.id);
      if (history.some((item) => item.id === meeting.id && item.feedback.length > 0)) {
        ended = meeting;
        break;
      }
    }
    await api.dispose();
    if (!found) throw new Error('The sample data has no meeting to come, for the pages of a meeting and of a candidate.');
    if (!ended) throw new Error('The sample data has no meeting in History that took place and has feedback, for the gray cards of History.');
    sample = found;
    past = ended;
  });

  const cases: Case[] = [
    {
      id: 'E2E-4.3',
      page: 'Dashboard',
      path: () => '/',
      heading: () => 'Upcoming Meetings',
    },
    {
      id: 'E2E-4.4',
      page: 'New Meeting',
      path: () => '/meetings/new',
      heading: () => 'Schedule a New Meeting',
    },
    {
      id: 'E2E-4.5',
      page: 'Edit Meeting',
      path: () => `/meetings/${sample.id}/edit`,
      heading: () => 'Edit Meeting',
    },
    {
      id: 'E2E-4.6',
      page: 'Candidate Summary',
      path: () => `/candidates/${sample.candidate.id}`,
      heading: () => sample.candidate.name,
    },
    { id: 'E2E-4.7', page: 'Team', path: () => '/team', heading: () => 'Team' },
    {
      id: 'E2E-4.8',
      page: 'My Calendar',
      path: () => '/calendar',
      heading: () => 'My Calendar',
    },
    {
      id: 'E2E-4.9',
      page: 'Not Found',
      path: () => '/no-such-page',
      heading: () => 'Page not found',
    },
    {
      id: 'E2E-4.10',
      page: 'Meeting History',
      path: () => '/?view=history',
      heading: () => 'Meeting History',
    },
    {
      id: 'E2E-4.11',
      page: 'Candidate Summary, History',
      path: () => `/candidates/${past.candidate.id}`,
      heading: () => past.candidate.name,
      then: async (page) => {
        await page.getByRole('tab', { name: /^History \(\d+\)/ }).click();
        await expect(page.getByRole('tab', { name: /^History \(\d+\)/, selected: true })).toBeVisible();
      },
    },
  ];
  for (const item of cases) {
    test(`${item.id}: ${item.page} at every width in both themes`, { annotation: annotation('Recruiter', item.page) }, async ({ page }) => check(page, item));
  }
});
