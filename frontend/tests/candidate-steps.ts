import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect } from 'vitest';
import { db, ids, signInAs } from '../src/mocks/db';
import { renderApp } from './render-app';

/** What the tests of the candidate page share. The sample data is seen on Dec 16, 2026, 10:00 AM. */

/** Alice, Dec 18, 10:00 to 11:00, with Dan and Mia */
export const NEXT = 'Alice – Software Engineer';
/** Alice, Dec 14, with Dan and his feedback */
export const PAST = 'Round 1 – Coding';
/** Hiro, today from 9:45 to 10:45, with Mia */
export const RUNNING = 'Round 2 – API design';

export const idOf = (name: string) => db.candidates.find((candidate) => candidate.name === name)?.id ?? '';

export function meetingOf(name: string, title: string) {
  const found = db.meetings.find((meeting) => meeting.candidateId === idOf(name) && meeting.title === title);
  if (!found) throw new Error('No such meeting');
  return found;
}

export async function openCandidate(name = 'Alice', user: 'recruiter' | 'dan' | 'mia' = 'recruiter') {
  signInAs(ids[user]);
  const app = renderApp(`/candidates/${idOf(name)}`);
  await screen.findByRole('heading', { name, level: 1 });
  return app;
}

type TabName = 'Meeting Info' | 'History';

/** A tab of meetings by its name, whatever the number of meetings after it. antd puts "Tab 1 of 2" before the name of one in focus. */
export const tab = (name: TabName) => screen.getByRole('tab', { name: new RegExp(`${name} \\(\\d+\\)$`) });
export const showTab = (name: TabName) => userEvent.click(tab(name));

/** The notes, or the tab of meetings that is in view. Fails for a tab that is not. */
export function section(name: TabName | 'Interview Notes') {
  if (name === 'Interview Notes') return within(screen.getByRole('region', { name }));
  const chosen = tab(name);
  if (chosen.getAttribute('aria-selected') !== 'true') throw new Error(`${name} is not the tab in view`);
  const panel = document.getElementById(chosen.getAttribute('aria-controls') ?? '');
  if (!panel) throw new Error(`No panel for ${name}`);
  return within(panel);
}
type Scope = Pick<ReturnType<typeof section>, 'getByRole'>;

export function cardIn(scope: Scope, title: string) {
  const item = scope.getByRole('heading', { name: title, level: 2 }).closest('li');
  if (!item) throw new Error('No such card');
  return within(item);
}
export const card = (title: string) => cardIn(screen, title);

export const titles = (scope: ReturnType<typeof section>) =>
  scope.queryAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);

/**
 * A dialog by its title. Not by its accessible name: while testing, antd gives the same id to everything on the page,
 * so that the name of a dialog can come from another element. The browser has the right one.
 */
export const dialog = (title: string) =>
  waitFor(() => {
    const found = screen.getAllByRole('dialog').find((element) => within(element).queryAllByText(title, { selector: 'div' }).length > 0);
    if (!found) throw new Error(`No dialog "${title}"`);
    return within(found);
  });

/** There are no animations in jsdom, so the end of the closing one is told here. An open dialog stays open. */
export const noDialog = () =>
  waitFor(() => {
    for (const element of screen.queryAllByRole('dialog')) fireEvent(element, new Event('webkitAnimationEnd'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
