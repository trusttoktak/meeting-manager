import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Meeting } from '../src/api/types';
import { apiAs, createMeeting } from './support/api.ts';
import { dayOf, periodOf, timeOf } from './support/dates.ts';
import { INTERVIEWER_STATE, readRun, RECRUITER_STATE, TIMEZONE } from './support/env.ts';
import { ROLE_NOTE, SPEC_NOTE } from './support/notes.ts';
import { DAY_WAIT, planMeeting, START_GRACE, START_WAIT } from './support/start.ts';
import { step } from './support/step.ts';
import { escapeRegExp } from './support/text.ts';

test.use({ storageState: INTERVIEWER_STATE });

test(
  'E2E-3: an interviewer sees their meeting, saves it to a calendar and gives feedback once it starts',
  {
    annotation: [
      {
        type: ROLE_NOTE,
        description: 'Interviewer (the recruiter books through the API)',
      },
      {
        type: SPEC_NOTE,
        description: 'SPEC 10 path 3; 4.2, 4.4, 4.5, 4.9, R6',
      },
    ],
  },
  async ({ page }) => {
    test.setTimeout(START_WAIT + 2 * 60_000);
    const { runId, interviewer } = readRun();
    const name = `e2e-${runId} Candidate feedback`;
    const title = `e2e-${runId} Feedback`;

    // The meeting stays on the day it is booked (SPEC 4.3): just before midnight it is shorter, or the test waits for the next day.
    let plan = planMeeting(Date.now(), TIMEZONE);
    if (!plan) {
      test.setTimeout(test.info().timeout + DAY_WAIT);
      while (!(plan = planMeeting(Date.now(), TIMEZONE))) await page.waitForTimeout(5_000);
    }
    const { startAt, endAt, waitUntil } = plan;
    const recruiter = await apiAs(RECRUITER_STATE);
    let meeting: Meeting;
    try {
      meeting = await createMeeting(recruiter, {
        candidate: {
          name,
          email: `e2e-${runId}-feedback@example.com`,
          position: 'BACKEND_ENGINEER',
        },
        title,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        status: 'CONFIRMED',
        type: 'GOOGLE_MEET',
        interviewerIds: [interviewer.id],
      });
    } finally {
      await recruiter.dispose();
    }
    const card = page.getByRole('listitem').filter({
      has: page.getByRole('heading', { name: title, exact: true }),
    });

    await step(
      page,
      'Open the dashboard with My interviews only and search for the candidate',
      `The meeting "${title}" is in Upcoming (SPEC 4.2, 3)`,
      async () => {
        await page.goto('/');
        await expect(page.getByRole('heading', { name: 'Upcoming Meetings', exact: true })).toBeVisible();
        // Chosen for an interviewer when the dashboard opens (SPEC 4.2)
        await expect(page.getByRole('checkbox', { name: 'My interviews only' })).toBeChecked();
        await expect(page).toHaveURL(/[?&]mine=true/);
        await page.getByRole('searchbox', { name: 'Search candidate or title' }).fill(name);
        await expect(
          page.getByRole('link', {
            name: new RegExp(`^View Details: .*${escapeRegExp(name)}`),
          }),
        ).toBeVisible();
        await expect(page.getByText(periodOf(startAt, endAt))).toBeVisible();
      },
    );

    await step(page, 'Open My Calendar', 'Today is chosen, and its list has the meeting at its time (SPEC 4.9)', async () => {
      await page.getByRole('link', { name: 'My Calendar' }).first().click();
      await expect(page.getByRole('heading', { name: 'My Calendar', exact: true })).toBeVisible();
      const today = dayOf(new Date());
      await expect(page.getByRole('button', { name: new RegExp(`^${escapeRegExp(today)}\\b`), pressed: true })).toBeVisible();
      await expect(page.getByRole('link', { name: new RegExp(escapeRegExp(name)) })).toContainText(`${timeOf(startAt)} – ${timeOf(endAt)}`);
    });

    await step(
      page,
      'Open the meeting from the calendar, before it starts',
      'The page of the candidate, with the meeting and Add to Calendar, but no Add Feedback yet (SPEC 4.4, R6)',
      async () => {
        await page.getByRole('link', { name: new RegExp(escapeRegExp(name)) }).click();
        await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        await expect(card).toContainText(periodOf(startAt, endAt));
        await expect(card.getByRole('button', { name: /^Add to Calendar/ })).toBeVisible();
        if (Date.now() >= startAt.getTime())
          throw new Error('The meeting started before this step, so it cannot show that Add Feedback waits for the start.');
        await expect(card.getByRole('button', { name: /^Add Feedback/ })).toHaveCount(0);
      },
    );

    await step(
      page,
      'Press Add to Calendar',
      'A file whose name ends in .ics, sent as text/calendar, with BEGIN:VCALENDAR, the id of the meeting as its UID and the title as its SUMMARY (SPEC 4.4, 8)',
      async () => {
        const [response, download] = await Promise.all([
          page.waitForResponse((answer) => new URL(answer.url()).pathname === `/api/meetings/${meeting.id}/ics`),
          page.waitForEvent('download'),
          card.getByRole('button', { name: /^Add to Calendar/ }).click(),
        ]);
        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toMatch(/^text\/calendar\b/);
        expect(download.suggestedFilename()).toMatch(/\.ics$/);
        // A long line goes on in the next one, after a space.
        const text = readFileSync(await download.path(), 'utf8').replace(/\r\n[ \t]/g, '');
        expect(text).toMatch(/^BEGIN:VCALENDAR\r?$/m);
        expect(text).toMatch(new RegExp(`^UID:${escapeRegExp(meeting.id)}\\r?$`, 'm'));
        expect(text).toMatch(new RegExp(`^SUMMARY:${escapeRegExp(title)}\\r?$`, 'm'));
      },
    );

    await step(
      page,
      'Wait until the meeting starts, at most 3 minutes from booking',
      `Add Feedback appears once the meeting has started, within ${START_GRACE / 1000} seconds (SPEC 4.4, R6)`,
      async () => {
        await expect(async () => {
          await page.reload();
          await expect(card.getByRole('button', { name: /^Add Feedback/ })).toBeVisible({ timeout: 2_000 });
        }, `Add Feedback did not appear within ${START_GRACE / 1000} seconds of the start of the meeting at ${startAt.toISOString()}.`).toPass({
          // Never 0, which toPass reads as no limit
          timeout: Math.max(waitUntil.getTime() - Date.now(), 1_000),
          intervals: [5_000],
        });
      },
    );

    // The dialog has its own step, so that its picture shows it filled in.
    const form = page.getByRole('dialog', { name: 'Add Feedback' });
    const comment = `e2e-${runId}: clear answers on API design.`;
    await step(
      page,
      'Press Add Feedback, choose 4 and write a comment',
      'The dialog "Add Feedback" with Rating and Comment, and 4 chosen (SPEC 4.5)',
      async () => {
        await card.getByRole('button', { name: /^Add Feedback/ }).click();
        // The user presses the 4 that is shown: the radio itself is hidden in it, 0 × 0.
        const rating = form.getByRole('radiogroup', { name: 'Rating' });
        await rating.getByText('4', { exact: true }).click();
        await expect(rating.getByRole('radio', { name: '4' })).toBeChecked();
        await form.getByRole('textbox', { name: 'Comment' }).fill(comment);
      },
    );

    await step(
      page,
      'Press Save Feedback',
      '"Feedback saved", and the meeting shows 4 / 5, the comment and who gave it (SPEC 4, 4.4, 4.5)',
      async () => {
        await form.getByRole('button', { name: 'Save Feedback' }).click();
        await expect(page.getByText('Feedback saved')).toBeVisible();
        await expect(form).toBeHidden();
        // In the feedback itself: the card names the interviewer already
        const given = card.getByRole('list', { name: `Feedback: ${title}` });
        await expect(given).toContainText('4 / 5');
        await expect(given).toContainText(comment);
        await expect(given).toContainText(`${interviewer.name} · `);
      },
    );
  },
);
