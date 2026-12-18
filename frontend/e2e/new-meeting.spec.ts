import { expect, test, type Page } from '@playwright/test';
import type { Session } from '../src/api/types';
import { dayFromToday } from './support/dates.ts';
import { readRun } from './support/env.ts';
import { ROLE_NOTE, SPEC_NOTE } from './support/notes.ts';
import { step } from './support/step.ts';
import { escapeRegExp } from './support/text.ts';

// The recruiter, with the session of their project: on the phone, of the login on the phone (SPEC 10)

/** Types into a date or time field, as with a keyboard */
async function typeWhen(page: Page, name: 'Date' | 'Start' | 'End', text: string) {
  const field = page.getByRole('textbox', { name, exact: true });
  await field.click();
  await field.fill(text);
  await field.press('Enter');
  await expect(field).toHaveValue(text);
}

/** Picks an option of a select. Its title is on the option, and also on the choice once it is made, so the last one. */
async function pick(page: Page, name: string, option: string | RegExp, search?: string) {
  const field = page.getByRole('combobox', { name, exact: true });
  await field.click();
  if (search) await field.pressSequentially(search);
  await page.getByTitle(option).last().click();
}

/** A meeting on the page of its candidate, by its title */
const cardOf = (page: Page, title: string) =>
  page.getByRole('listitem').filter({
    has: page.getByRole('heading', { name: title, exact: true }),
  });
const tabOf = (page: Page, name: 'Meeting Info' | 'History') => page.getByRole('tab', { name: new RegExp(`${name} \\(\\d+\\)`) });

test(
  'E2E-2: book a meeting, edit it, cancel it and delete it',
  {
    annotation: [
      { type: ROLE_NOTE, description: 'Recruiter' },
      { type: SPEC_NOTE, description: 'SPEC 10 path 2; 4.3, 4.4, R4' },
    ],
  },
  async ({ page }) => {
    const { runId, interviewer } = readRun();
    // The two windows book on the same day for the same interviewer, at different times.
    const phone = test.info().project.name === 'phone-dark';
    const tag = phone ? 'phone' : 'desktop';
    const name = `e2e-${runId} Candidate ${tag}`;
    const email = `e2e-${runId}-${tag}@example.com`;
    const day = dayFromToday(1);
    const [start, end, laterStart, laterEnd] = phone
      ? ['2:00 PM', '3:00 PM', '3:00 PM', '4:00 PM']
      : ['10:00 AM', '11:00 AM', '11:00 AM', '12:00 PM'];
    const booked = `${name} – QA Engineer`;
    const renamed = `e2e-${runId} Round 1 ${tag}`;
    let editPath = '';

    await step(page, 'Open Schedule Meeting from the dashboard', 'The booking form "Schedule a New Meeting" opens (SPEC 4.2, 4.3)', async () => {
      await page.goto('/');
      await page.getByRole('link', { name: 'Schedule Meeting' }).click();
      await expect(page.getByRole('heading', { name: 'Schedule a New Meeting', exact: true })).toBeVisible();
    });

    await step(
      page,
      `Fill in a new candidate, tomorrow ${start}–${end}, Onsite and the interviewer of this run, and leave the title empty`,
      'No field shows an error (SPEC 4.3)',
      async () => {
        await page.getByRole('combobox', { name: 'Candidate Name', exact: true }).fill(name);
        await page.getByRole('textbox', { name: 'Candidate Email', exact: true }).fill(email);
        await pick(page, 'Position', 'QA Engineer');
        await typeWhen(page, 'Date', day);
        await typeWhen(page, 'Start', start);
        await typeWhen(page, 'End', end);
        await pick(page, 'Meeting Type', 'Onsite');
        // Nobody new can be chosen while it is checked who is free at that time (SPEC 4.3).
        await pick(page, 'Interviewers', new RegExp(`^${escapeRegExp(interviewer.name)} · .* · Available$`), interviewer.name);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('alert')).toHaveCount(0);
      },
    );

    await step(
      page,
      'Press Book Meeting',
      `"Meeting booked", then the page of the candidate with the meeting "${booked}" on ${day} · ${start} – ${end}, Pending, with Edit Meeting, Cancel Meeting and Delete but no Add Feedback before it starts (SPEC 4, 4.3, 4.4)`,
      async () => {
        await page.getByRole('button', { name: 'Book Meeting' }).click();
        await expect(page.getByText('Meeting booked')).toBeVisible();
        await expect(page).toHaveURL(/\/candidates\/[^/]+$/);
        await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        const card = cardOf(page, booked);
        await expect(card).toContainText(`${day} · ${start} – ${end}`);
        await expect(card).toContainText('Pending');
        // The name tells this meeting apart from others with the same title by its start (SPEC 4, every page).
        await expect(card.getByRole('link', { name: `Edit Meeting: ${booked}, ${day} · ${start}`, exact: true })).toBeVisible();
        await expect(card.getByRole('button', { name: /^Cancel Meeting/ })).toBeVisible();
        await expect(card.getByRole('button', { name: /^Delete/ })).toBeVisible();
        await expect(card.getByRole('button', { name: /^Add Feedback/ })).toHaveCount(0);
        editPath = new URL((await card.getByRole('link', { name: 'Edit Meeting' }).getAttribute('href')) ?? '', page.url()).pathname;
        expect(editPath).toMatch(/^\/meetings\/[^/]+\/edit$/);
      },
    );

    await step(
      page,
      'Press Edit Meeting, give it a title, move it an hour later and press Save Changes',
      `"Changes saved", then the page of the candidate with "${renamed}" on ${day} · ${laterStart} – ${laterEnd} (SPEC 4, 4.3)`,
      async () => {
        await cardOf(page, booked).getByRole('link', { name: 'Edit Meeting' }).click();
        await expect(page.getByRole('heading', { name: 'Edit Meeting', exact: true })).toBeVisible();
        await page.getByRole('textbox', { name: 'Title', exact: true }).fill(renamed);
        // The end first, so that the period is never empty on the way.
        await typeWhen(page, 'End', laterEnd);
        await typeWhen(page, 'Start', laterStart);
        await page.getByRole('button', { name: 'Save Changes' }).click();
        await expect(page.getByText('Changes saved')).toBeVisible();
        await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        await expect(cardOf(page, renamed)).toContainText(`${day} · ${laterStart} – ${laterEnd}`);
      },
    );

    await step(page, 'Open the activity of the meeting', 'Lines that start with who did it: created the meeting, changed the title from the old to the new, changed the time, and no line for the end time, as the whole meeting moved (SPEC 4.4)', async () => {
      const card = cardOf(page, renamed);
      await card.getByRole('button', { name: /^Activity/ }).click();
      // Each line starts with who did it and ends with its date, as "<name> changed the title: <old> → <new>" (SPEC 4.4).
      // The date is left out here, so that a line still reads right however the date is written.
      const { user } = (await (await page.request.get('/api/auth/me')).json()) as Session;
      const who = escapeRegExp(user.name);
      await expect(card.getByText(new RegExp(`^${who} created the meeting( · |$)`))).toBeVisible();
      await expect(card.getByText(new RegExp(`^${who} changed the title: ${escapeRegExp(booked)} → ${escapeRegExp(renamed)}( · |$)`))).toBeVisible();
      await expect(card.getByText(new RegExp(`^${who} changed the time: `))).toBeVisible();
      // The meeting moved an hour and kept its length, so the end time has no line of its own.
      await expect(card.getByText(new RegExp(`^${who} changed the end time: `))).toHaveCount(0);
    });

    // Each dialog has its own step, so that its picture shows it open.
    const askToCancel = page.getByRole('dialog', { name: 'Cancel this meeting?' });
    await step(
      page,
      'Press Cancel Meeting',
      'A dialog asks "Cancel this meeting?", as the meeting will move to History as Cancelled (SPEC 4, 4.5)',
      async () => {
        await cardOf(page, renamed)
          .getByRole('button', { name: /^Cancel Meeting/ })
          .click();
        await expect(askToCancel).toContainText("It will move to History as Cancelled. This can't be undone.");
      },
    );

    await step(
      page,
      'Confirm with Cancel Meeting in the dialog',
      '"Meeting cancelled". In History as Cancelled, without Edit Meeting, Cancel Meeting and Add Feedback; Delete stays (SPEC 4, 4.4, R4)',
      async () => {
        await askToCancel.getByRole('button', { name: 'Cancel Meeting' }).click();
        await expect(page.getByText('Meeting cancelled')).toBeVisible();
        await expect(askToCancel).toBeHidden();
        await tabOf(page, 'History').click();
        const card = cardOf(page, renamed);
        await expect(card).toContainText('Cancelled');
        await expect(card.getByRole('link', { name: 'Edit Meeting' })).toHaveCount(0);
        await expect(card.getByRole('button', { name: /^Cancel Meeting/ })).toHaveCount(0);
        await expect(card.getByRole('button', { name: /^Add Feedback/ })).toHaveCount(0);
        await expect(card.getByRole('button', { name: /^Delete/ })).toBeVisible();
      },
    );

    const askToDelete = page.getByRole('dialog', { name: 'Delete this meeting?' });
    await step(
      page,
      'Press Delete',
      'A dialog asks "Delete this meeting?", as the meeting and its feedback will be removed for good (SPEC 4, 4.5)',
      async () => {
        await cardOf(page, renamed)
          .getByRole('button', { name: /^Delete/ })
          .click();
        await expect(askToDelete).toContainText('The meeting and its feedback will be permanently removed.');
      },
    );

    await step(
      page,
      'Confirm with Delete in the dialog',
      '"Meeting deleted". The meeting is gone from both tabs, and the candidate stays (SPEC 4, 4.4, 7)',
      async () => {
        await askToDelete.getByRole('button', { name: 'Delete', exact: true }).click();
        await expect(page.getByText('Meeting deleted')).toBeVisible();
        await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        await expect(tabOf(page, 'History')).toHaveAccessibleName(/History \(0\)/);
        await expect(tabOf(page, 'Meeting Info')).toHaveAccessibleName(/Meeting Info \(0\)/);
        await expect(cardOf(page, renamed)).toHaveCount(0);
      },
    );

    await step(
      page,
      'Open the address of the edit form of the deleted meeting',
      '"Page not found", with "Back to Dashboard" (SPEC 4)',
      async () => {
        await page.goto(editPath);
        await expect(page.getByRole('heading', { name: 'Page not found', exact: true })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Back to Dashboard', exact: true })).toBeVisible();
      },
    );
  },
);
