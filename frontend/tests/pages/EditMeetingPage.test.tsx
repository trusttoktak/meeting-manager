import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import type { MeetingUpdateInput } from '../../src/api/types';
import { db, ids, signInAs } from '../../src/mocks/db';
import type { MeetingRow } from '../../src/mocks/types';
import { choice, clickTime, descriptionOf, errorOf, field, findOption, findPopup, pick, setWhen, submitButton } from '../meeting-form-steps';
import { renderApp, setupMockApi } from '../render-app';

const server = setupMockApi();

/** Alice, Dec 18, 10:00 to 11:00, confirmed, Google Meet, with Dan and Mia */
const isAlice = (meeting: MeetingRow) => meeting.candidateId === ids.alice && meeting.description !== null;
const isPast = (meeting: MeetingRow) => meeting.candidateId === ids.alice && meeting.title === 'Round 1 – Coding';

function row(test: (meeting: MeetingRow) => boolean = isAlice) {
  const found = db.meetings.find(test);
  if (!found) throw new Error('No such meeting');
  return found;
}

async function open(meeting = row()) {
  signInAs(ids.recruiter);
  const app = renderApp(`/meetings/${meeting.id}/edit`);
  await screen.findByRole('heading', { name: 'Edit Meeting', level: 1 });
  return app;
}

/** Records the changes that reach the API. */
function recordChanges() {
  const bodies: MeetingUpdateInput[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PATCH') void request.clone().json().then((body) => bodies.push(body as MeetingUpdateInput));
  });
  return bodies;
}

describe('editing a meeting (SPEC 4.3)', () => {
  it('starts with what is stored, for a candidate that cannot be changed', async () => {
    await open();
    expect(choice('Candidate Name')).toHaveValue('Alice');
    expect(choice('Candidate Name')).toBeDisabled();
    expect(field('Candidate Email')).toBeDisabled();
    expect(choice('Position')).toBeDisabled();
    expect(field('Title')).toHaveValue('Alice – Software Engineer');
    expect(field('Date')).toHaveValue('Dec 18, 2026');
    expect(field('Start')).toHaveValue('10:00 AM');
    expect(field('End')).toHaveValue('11:00 AM');
    expect(field('Notes')).toHaveValue('Focus on system design.');
    for (const text of ['Google Meet', 'Confirmed', 'Dan', 'Mia']) expect(screen.getByTitle(text)).toBeInTheDocument();
  });

  it('sends only what changed, and opens the page of the candidate', async () => {
    const bodies = recordChanges();
    const { currentPath, router } = await open();
    await setWhen({ End: '11:30 AM' });
    await pick('Status', 'Pending');
    await userEvent.click(submitButton());
    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    expect(bodies).toEqual([{ endAt: '2026-12-18T04:30:00.000Z', status: 'PENDING' }]);
    expect(currentPath()).toBe(`/candidates/${ids.alice}`);
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('has nothing to save until something changes, and again when that is undone', async () => {
    await open();
    expect(submitButton()).toBeDisabled();
    await userEvent.type(field('Title'), '!');
    expect(submitButton()).toBeEnabled();
    await userEvent.type(field('Title'), '{Backspace}');
    expect(submitButton()).toBeDisabled();
  });

  it('R8: does not count its own time as busy', async () => {
    await open();
    await userEvent.click(choice('Interviewers'));
    expect(await findOption('Dan · dan@example.com · Available')).toBeInTheDocument();
    expect(screen.queryByTitle(/is busy at this time/)).not.toBeInTheDocument();
  });

  it('R2: does not check the start of a meeting in the past unless it is changed', async () => {
    const bodies = recordChanges();
    await open(row(isPast));
    await userEvent.type(field('Title'), ' test');
    await userEvent.click(submitButton());
    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    expect(bodies).toEqual([{ title: 'Round 1 – Coding test' }]);
  });

  it('R2: does not mark the stored times of a meeting in the past as wrong', async () => {
    await open(row(isPast));
    await userEvent.type(field('Title'), ' test');
    for (const name of ['Date', 'Start', 'End']) {
      expect(field(name)).not.toHaveAttribute('aria-invalid', 'true');
      expect(errorOf(field(name))).toBe('');
    }
  });

  it('R2: can put back the stored day and start of a meeting in the past, but no other day or time that is over', async () => {
    await open(row(isPast));
    expect(field('Date')).toHaveValue('Dec 14, 2026');
    await userEvent.click(field('Date'));
    await userEvent.click((await findPopup()).getByTitle('2026-12-15'));
    expect(field('Date')).toHaveValue('Dec 14, 2026');
    await userEvent.click((await findPopup()).getByTitle('2026-12-18'));
    expect(field('Date')).toHaveValue('Dec 18, 2026');
    await userEvent.click(field('Date'));
    await userEvent.click((await findPopup()).getByTitle('2026-12-14'));
    expect(field('Date')).toHaveValue('Dec 14, 2026');
    await userEvent.click(field('Start'));
    await clickTime('04');
    await userEvent.keyboard('{Escape}');
    expect(field('Start')).toHaveValue('2:00 PM');
    expect(submitButton()).toBeDisabled();
  });

  it('R2: does not take a new end that is over, for a running meeting', async () => {
    await open(row((meeting) => meeting.title === 'Round 2 – API design'));
    await setWhen({ End: '9:55 AM' });
    await userEvent.click(field('Title'));
    expect(field('End')).toHaveValue('9:55 AM');
    await waitFor(() => expect(errorOf(field('End'))).toBe('End time must be in the future.'));
  });

  it('has no hint about picking somebody, because the candidate cannot be changed', async () => {
    await open();
    expect(descriptionOf(choice('Candidate Name'))).toBe('');
  });

  it('R2: checks a start that is changed', async () => {
    await open(row(isPast));
    await setWhen({ Start: '1:30 PM' });
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Start'))).toBe('Start time must be in the future.'));
  });

  it('R2: lets the end of a running meeting be changed', async () => {
    const bodies = recordChanges();
    await open(row((meeting) => meeting.title === 'Round 2 – API design'));
    expect(field('Start')).toHaveValue('9:45 AM');
    await setWhen({ End: '11:15 AM' });
    await userEvent.click(submitButton());
    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    expect(bodies).toEqual([{ endAt: '2026-12-16T04:15:00.000Z' }]);
  });

  it('can change another field of a meeting that crosses midnight, but a new time must fit in one day', async () => {
    const meeting = Object.assign(row(), { startAt: '2026-12-18T16:30:00.000Z', endAt: '2026-12-18T17:30:00.000Z' });
    const bodies = recordChanges();
    await open(meeting);
    expect(field('End')).toHaveValue('12:30 AM');
    await setWhen({ Start: '11:00 PM' });
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('End'))).toBe('End time must be after start time.'));
    await setWhen({ Start: '11:30 PM' });
    await userEvent.type(field('Notes'), '!');
    await userEvent.click(submitButton());
    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    expect(bodies).toEqual([{ description: 'Focus on system design.!' }]);
  });

  it('keeps a former interviewer whose account is disabled, marked as such, until they are taken out', async () => {
    const mia = db.users.find((user) => user.id === ids.mia);
    if (mia) mia.status = 'DISABLED';
    const bodies = recordChanges();
    await open();
    expect(await screen.findByTitle('Mia (disabled)')).toHaveTextContent('Mia · Disabled');
    await userEvent.click(screen.getByRole('button', { name: 'Remove Mia · mia@example.com' }));
    await userEvent.click(submitButton());
    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    expect(bodies).toEqual([{ interviewerIds: [ids.dan] }]);
  });

  it('R12: says above the button that a closed candidate cannot get a new time', async () => {
    const ivy = db.candidates.find((candidate) => candidate.name === 'Ivy');
    await open(row((meeting) => meeting.candidateId === ivy?.id));
    await setWhen({ Date: 'Dec 20, 2026' });
    await userEvent.click(submitButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('This candidate already has a final outcome.');
    expect(field('Date')).toHaveValue('Dec 20, 2026');
  });

  it('R4: opens the page of the candidate for a cancelled meeting, and says why', async () => {
    signInAs(ids.recruiter);
    const cancelled = row((meeting) => meeting.status === 'CANCELLED');
    const { currentPath, router } = renderApp(`/meetings/${cancelled.id}/edit`);
    expect(await screen.findByText("Cancelled meetings can't be edited")).toBeInTheDocument();
    expect(currentPath()).toBe(`/candidates/${cancelled.candidateId}`);
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('shows Not Found for a meeting that was deleted', async () => {
    signInAs(ids.recruiter);
    renderApp('/meetings/00000000-0000-4000-8000-000000000000/edit');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('can try again when the meeting cannot be loaded', async () => {
    signInAs(ids.recruiter);
    server.use(http.get('/api/meetings/:id', () => HttpResponse.error(), { once: true }));
    renderApp(`/meetings/${row().id}/edit`);
    expect(await screen.findByRole('heading', { name: "Couldn't load the meeting" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Edit Meeting', level: 1 })).toBeInTheDocument();
  });

  it('R7: sends an interviewer back to the dashboard', async () => {
    signInAs(ids.dan);
    const { currentPath } = renderApp(`/meetings/${row().id}/edit`);
    expect(await screen.findByRole('heading', { name: 'Upcoming Meetings', level: 1 })).toBeInTheDocument();
    expect(currentPath()).toBe('/?mine=true');
  });

  it('goes back from a direct link to the page of the candidate', async () => {
    const { currentPath } = await open();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(currentPath()).toBe(`/candidates/${ids.alice}`));
  });

  it('sends only what changed, also when an earlier save ends while the form is open', async () => {
    const bodies = recordChanges();
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    server.use(http.patch('/api/meetings/:id', async () => { await gate; }, { once: true }));
    const { router } = await open();
    await userEvent.type(field('Title'), ' 2');
    await userEvent.click(submitButton());
    await waitFor(() => expect(bodies).toHaveLength(1));
    await userEvent.click(screen.getByRole('link', { name: 'Meetings' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Leave' }));
    await screen.findByRole('heading', { name: 'Upcoming Meetings', level: 1 });
    await act(() => router.navigate(`/meetings/${row().id}/edit`));
    await screen.findByRole('heading', { name: 'Edit Meeting', level: 1 });
    await userEvent.type(field('Notes'), '!');
    answer();
    await screen.findByText('Changes saved');
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    await userEvent.click(submitButton());
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]).toEqual({ description: 'Focus on system design.!' });
  });

  it('opens with the latest data, not with what an earlier visit loaded', async () => {
    const { router, currentPath } = await open();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(currentPath()).toBe(`/candidates/${ids.alice}`));
    row().title = 'Changed by someone else';
    await act(() => router.navigate(`/meetings/${row().id}/edit`));
    await screen.findByRole('heading', { name: 'Edit Meeting', level: 1 });
    expect(field('Title')).toHaveValue('Changed by someone else');
  });
});
