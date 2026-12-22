import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { NavigationType } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { MeetingCreateInput } from '../../src/api/types';
import { db, ids, signInAs } from '../../src/mocks/db';
import { logoutButton } from '../auth-steps';
import { noDialog } from '../candidate-steps';
import { choice, clickTime, descriptionOf, errorOf, field, fillMeeting, fillNewCandidate, findOption, findPopup, pick, setWhen, submitButton } from '../meeting-form-steps';
import { renderApp, setupMockApi } from '../render-app';

const server = setupMockApi();

async function open(path = '/meetings/new') {
  signInAs(ids.recruiter);
  const app = renderApp(path);
  await screen.findByRole('heading', { name: 'Schedule a New Meeting', level: 1 });
  return app;
}

/** Records the bookings that reach the API. */
function recordBookings() {
  const bodies: MeetingCreateInput[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && request.url.endsWith('/api/meetings')) {
      void request.clone().json().then((body) => bodies.push(body as MeetingCreateInput));
    }
  });
  return bodies;
}

const idOf = (name: string) => db.candidates.find((candidate) => candidate.name === name)?.id ?? '';

/** Holds the answers about one candidate until they are let go. answer() waits until they have reached the page. */
function holdCandidates() {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  const held = {
    asked: 0,
    answered: 0,
    answer: async () => {
      release();
      await waitFor(() => expect(held.answered).toBe(held.asked));
      // What the page does with the answers
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    },
  };
  server.use(http.get('/api/candidates/:id', async () => { held.asked += 1; await gate; }));
  server.events.on('response:mocked', ({ request }) => {
    if (/\/api\/candidates\/[^/]+$/.test(new URL(request.url).pathname)) held.answered += 1;
  });
  return held;
}

/** Someone else reopens the candidate. */
function reopen(name: string) {
  const candidate = db.candidates.find((item) => item.name === name);
  if (!candidate) throw new Error(`No ${name}`);
  candidate.outcome = 'IN_PROGRESS';
  return candidate;
}
const ALICE = 'Alice · alice@example.com · Software Engineer';

describe('booking a meeting (SPEC 4.3)', () => {
  it('books a meeting for a new candidate and opens their page', async () => {
    const bodies = recordBookings();
    const { currentPath, router } = await open();
    await fillNewCandidate();
    await fillMeeting();
    await pick('Interviewers', /^Dan · dan@example.com/);
    await userEvent.type(field('Notes'), 'Room 4');
    await userEvent.click(submitButton());
    expect(await screen.findByText('Meeting booked')).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        candidate: { name: 'Nina', email: 'nina@example.com', position: 'QA_ENGINEER' },
        title: '',
        description: 'Room 4',
        startAt: '2026-12-20T03:00:00.000Z',
        endAt: '2026-12-20T04:00:00.000Z',
        status: 'PENDING',
        type: 'ONSITE',
        interviewerIds: [ids.dan],
      },
    ]);
    expect(currentPath()).toBe(`/candidates/${idOf('Nina')}`);
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it.each(['a!b@example.com', 'ä@example.com', 'nina@example'])('rejects %s as the API would, at the field, and sends nothing', async (email) => {
    const bodies = recordBookings();
    await open();
    await fillMeeting();
    await userEvent.clear(field('Candidate Email'));
    await userEvent.type(field('Candidate Email'), email);
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Candidate Email'))).toBe('Enter a valid email address'));
    expect(bodies).toEqual([]);
  });

  it('asks for everything that is missing, and sends nothing', async () => {
    const bodies = recordBookings();
    await open();
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(choice('Candidate Name'))).toBe('Enter a name'));
    expect(errorOf(field('Candidate Email'))).toBe('Enter an email');
    expect(errorOf(choice('Position'))).toBe('Select a position');
    expect(errorOf(field('Date'))).toBe('Select a date');
    expect(errorOf(field('Start'))).toBe('Select a start time');
    expect(errorOf(field('End'))).toBe('Select an end time');
    expect(errorOf(choice('Meeting Type'))).toBe('Select a meeting type');
    expect(bodies).toEqual([]);
  });

  it('does not complain about the times before the user gets to them', async () => {
    await open();
    await setWhen({ Date: 'Dec 20, 2026' });
    await userEvent.type(field('Title'), 'Round 1');
    expect(errorOf(field('Start'))).toBe('');
    expect(errorOf(field('End'))).toBe('');
  });

  it('R1: the end must be after the start', async () => {
    await open();
    await setWhen({ Date: 'Dec 20, 2026', Start: '10:00 AM', End: '10:00 AM' });
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('End'))).toBe('End time must be after start time.'));
    await setWhen({ Start: '9:00 AM' });
    await waitFor(() => expect(errorOf(field('End'))).toBe(''));
  });

  it('R2: the start must be in the future', async () => {
    await open();
    // It is 10:00 AM on Dec 16.
    await setWhen({ Date: 'Dec 16, 2026', Start: '10:00 AM', End: '11:00 AM' });
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Start'))).toBe('Start time must be in the future.'));
    await setWhen({ Date: 'Dec 17, 2026' });
    await waitFor(() => expect(errorOf(field('Start'))).toBe(''));
  });

  // It is 10:00 AM on Dec 16, 2026.
  it('R2: does not offer a day that is over', async () => {
    await open();
    await userEvent.click(field('Date'));
    await userEvent.click((await findPopup()).getByTitle('2026-12-15'));
    expect(field('Date')).toHaveValue('');
    await userEvent.click((await findPopup()).getByTitle('2026-12-16'));
    expect(field('Date')).toHaveValue('Dec 16, 2026');
  });

  it('R2: does not offer a time of today that is over', async () => {
    await open();
    await setWhen({ Date: 'Dec 16, 2026' });
    await userEvent.click(field('Start'));
    await clickTime('09');
    expect(field('Start')).toHaveValue('');
    await clickTime('11');
    await clickTime('30', 'minute');
    await userEvent.keyboard('{Enter}');
    expect(field('Start')).toHaveValue('11:30 AM');
  });

  it('offers every time of a later day', async () => {
    await open();
    await setWhen({ Date: 'Dec 17, 2026' });
    await userEvent.click(field('Start'));
    await clickTime('09');
    await userEvent.keyboard('{Enter}');
    expect(field('Start')).toHaveValue('9:00 AM');
  });

  it('R1: offers only an end after the start', async () => {
    await open();
    await setWhen({ Date: 'Dec 20, 2026', Start: '10:30 AM' });
    await userEvent.click(field('End'));
    await clickTime('09');
    expect(field('End')).toHaveValue('');
    await clickTime('10');
    await clickTime('30', 'minute');
    await userEvent.keyboard('{Enter}');
    expect(field('End')).toHaveValue('10:31 AM');
  });

  it('R2: says at the field that a typed day or time is over, and keeps what was typed', async () => {
    await open();
    await setWhen({ Date: 'Dec 15, 2026', Start: '10:00 AM', End: '11:00 AM' });
    await userEvent.click(field('Title'));
    expect(field('Date')).toHaveValue('Dec 15, 2026');
    await waitFor(() => expect(errorOf(field('Date'))).toBe('Date must be today or later.'));
    await setWhen({ Date: 'Dec 16, 2026', End: '9:00 AM' });
    await userEvent.click(field('Title'));
    expect(field('End')).toHaveValue('9:00 AM');
    await waitFor(() => expect(errorOf(field('End'))).toBe('End time must be after start time.'));
    expect(errorOf(field('Date'))).toBe('');
  });

  it('R2: says when saving that the start has passed in the meantime', async () => {
    const bodies = recordBookings();
    await open();
    await fillNewCandidate();
    await fillMeeting();
    await setWhen({ Date: 'Dec 16, 2026', Start: '10:05 AM' });
    await userEvent.click(field('Title'));
    expect(errorOf(field('Start'))).toBe('');
    vi.setSystemTime(new Date('2026-12-16T03:06:00.000Z'));
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Start'))).toBe('Start time must be in the future.'));
    expect(field('Start')).toHaveValue('10:05 AM');
    expect(bodies).toEqual([]);
  });

  it('takes a typed time with Enter, without booking yet', async () => {
    const bodies = recordBookings();
    await open();
    await fillNewCandidate();
    await fillMeeting();
    await setWhen({ End: '11:30 AM' });
    await userEvent.type(field('Notes'), 'Not sent yet');
    expect(bodies).toEqual([]);
    expect(submitButton()).toBeInTheDocument();
  });

  it('names the timezone above the times (SPEC 5)', async () => {
    await open();
    const note = screen.getByText('Times shown in Asia/Bangkok (GMT+7)');
    expect(note.compareDocumentPosition(field('Date')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('R7: sends an interviewer back to the dashboard', async () => {
    signInAs(ids.dan);
    const { currentPath } = renderApp('/meetings/new');
    expect(await screen.findByRole('heading', { name: 'Upcoming Meetings', level: 1 })).toBeInTheDocument();
    expect(currentPath()).toBe('/?mine=true');
  });
});

describe('the candidate of a booking (SPEC 4.3)', () => {
  it('says under the name what can be done there', async () => {
    await open();
    expect(descriptionOf(choice('Candidate Name'))).toBe('Pick someone from the list, or type a new name to add them.');
    expect(screen.getByText('Pick someone from the list, or type a new name to add them.')).toBeVisible();
  });

  it('opens the list with one click, every time, and keeps it open', async () => {
    await open();
    for (const visit of ['first', 'second', 'third']) {
      await userEvent.click(choice('Candidate Name'));
      await waitFor(() => expect(choice('Candidate Name'), visit).toHaveAttribute('aria-expanded', 'true'));
      expect(await findOption(ALICE)).toBeInTheDocument();
      await userEvent.click(choice('Candidate Name'));
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(choice('Candidate Name'), visit).toHaveAttribute('aria-expanded', 'true');
      await userEvent.click(field('Title'));
      await waitFor(() => expect(choice('Candidate Name'), visit).toHaveAttribute('aria-expanded', 'false'));
    }
  });

  it('does not open the list when the names arrive after the user has moved on', async () => {
    await open();
    let answer = () => {};
    const held = new Promise<void>((resolve) => (answer = resolve));
    let asked = false;
    server.use(
      http.get('/api/candidates', async () => {
        asked = true;
        await held;
      }),
    );
    await userEvent.click(choice('Candidate Name'));
    await waitFor(() => expect(asked).toBe(true));
    await userEvent.click(field('Title'));
    answer();
    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    expect(choice('Candidate Name')).toHaveAttribute('aria-expanded', 'false');
    expect(field('Title')).toHaveFocus();
  });

  it('closes the list once somebody is picked, and can open it again', async () => {
    await open();
    await userEvent.click(choice('Candidate Name'));
    await userEvent.click(await findOption(ALICE));
    await waitFor(() => expect(choice('Candidate Name')).toHaveAttribute('aria-expanded', 'false'));
    await userEvent.click(choice('Candidate Name'));
    await waitFor(() => expect(choice('Candidate Name')).toHaveAttribute('aria-expanded', 'true'));
  });

  it.each(['ali', 'alice@exam'])('finds an existing candidate by "%s" and locks the rest', async (text) => {
    const bodies = recordBookings();
    await open();
    await userEvent.type(choice('Candidate Name'), text);
    await userEvent.click(await findOption(ALICE));
    expect(choice('Candidate Name')).toHaveValue('Alice');
    expect(field('Candidate Email')).toHaveValue('alice@example.com');
    expect(field('Candidate Email')).toBeDisabled();
    expect(choice('Position')).toBeDisabled();
    await fillMeeting();
    await userEvent.click(submitButton());
    expect(await screen.findByText('Meeting booked')).toBeInTheDocument();
    expect(bodies[0]).toMatchObject({ candidateId: ids.alice });
    expect(bodies[0]).not.toHaveProperty('candidate');
  });

  it.each([
    ['Ivy', 'Ivy · ivy@example.com · Software Engineer · Passed · Reopen to schedule', 'Passed'],
    ['Jon', 'Jon · jon@example.com · Frontend Engineer · Rejected · Reopen to schedule', 'Rejected'],
  ])('R12: opens the page of %s, who is closed, instead of choosing them', async (name, option, outcome) => {
    const { currentPath, router } = await open();
    await userEvent.type(choice('Candidate Name'), name);
    const found = await findOption(option);
    expect(within(found).getByText(outcome)).toBeInTheDocument();
    expect(within(found).getByText('Reopen to schedule')).toBeInTheDocument();
    await userEvent.click(found);
    expect(await screen.findByText('Reopen this candidate to schedule a meeting')).toBeInTheDocument();
    expect(currentPath()).toBe(`/candidates/${idOf(name)}`);
    // Back goes to the form, and not to this page again.
    await act(() => router.navigate(-1));
    expect(await screen.findByRole('heading', { name: 'Schedule a New Meeting', level: 1 })).toBeInTheDocument();
    expect(currentPath()).toBe('/meetings/new');
  });

  it('R12: does not ask about the fields of a candidate before opening the closed one', async () => {
    const { currentPath } = await open();
    await userEvent.type(field('Candidate Email'), 'nina@example.com');
    await pick('Position', 'QA Engineer');
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    await userEvent.click(await findOption(/^Ivy · /));
    expect(await screen.findByText('Reopen this candidate to schedule a meeting')).toBeInTheDocument();
    expect(currentPath()).toBe(`/candidates/${idOf('Ivy')}`);
  });

  it('R12: asks about the fields of a candidate when Back goes to the form for a next round', async () => {
    const { router, currentPath } = await open(`/meetings/new?candidateId=${ids.alice}`);
    await act(() => router.navigate('/meetings/new'));
    await waitFor(() => expect(choice('Candidate Name')).toHaveValue(''));
    await userEvent.type(choice('Candidate Name'), 'Nina');
    act(() => void router.navigate(-1));
    expect(await screen.findByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
    expect(currentPath()).toBe('/meetings/new');
  });

  it('R12: picks one who was reopened after the list was loaded, in the same form, with what was entered (SPEC 4.3)', async () => {
    const bodies = recordBookings();
    const { currentPath } = await open();
    await userEvent.type(field('Title'), 'Round 2');
    await fillMeeting();
    await userEvent.type(choice('Candidate Name'), 'iv');
    const found = await findOption(/^Ivy · .* · Passed · Reopen to schedule$/);
    const ivy = reopen('Ivy');
    await userEvent.click(found);
    await waitFor(() => expect(field('Candidate Email')).toHaveValue('ivy@example.com'));
    expect(field('Candidate Email')).toBeDisabled();
    expect(choice('Candidate Name')).toHaveValue('Ivy');
    expect(field('Title')).toHaveValue('Round 2');
    expect(field('Date')).toHaveValue('Dec 20, 2026');
    expect(screen.queryByRole('dialog', { name: 'Leave without saving?' })).not.toBeInTheDocument();
    expect(currentPath()).toBe('/meetings/new');
    await userEvent.click(submitButton());
    await waitFor(() => expect(currentPath()).toBe(`/candidates/${ivy.id}`));
    expect(bodies).toEqual([expect.objectContaining({ candidateId: ivy.id, title: 'Round 2' })]);
  });

  it('R12: opens the page of one picked as closed when they cannot be loaded again, as before', async () => {
    const { currentPath } = await open();
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    const found = await findOption(/^Ivy · /);
    server.use(http.get('/api/candidates/:id', () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x' } }, { status: 500 }), { once: true }));
    await userEvent.click(found);
    expect(await screen.findByText('Reopen this candidate to schedule a meeting')).toBeInTheDocument();
    expect(currentPath()).toBe(`/candidates/${idOf('Ivy')}`);
  });

  it('R12: does not pick one who was reopened when the name was changed while they were loaded again', async () => {
    const { currentPath } = await open();
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    const found = await findOption(/^Ivy · /);
    reopen('Ivy');
    const held = holdCandidates();
    await userEvent.click(found);
    await waitFor(() => expect(held.asked).toBe(1));
    await userEvent.type(choice('Candidate Name'), ' Nina');
    await held.answer();
    expect(choice('Candidate Name')).toHaveValue('Ivy Nina');
    expect(field('Candidate Email')).toBeEnabled();
    expect(field('Candidate Email')).toHaveValue('');
    expect(currentPath()).toBe('/meetings/new');
  });

  it('R12: shows that one picked as closed is loaded again, and stays where the user went meanwhile', async () => {
    const { router } = await open();
    const page = () => router.state.location.pathname;
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    const found = await findOption(/^Ivy · /);
    expect(screen.queryByLabelText('loading')).not.toBeInTheDocument();
    const held = holdCandidates();
    await userEvent.click(found);
    await waitFor(() => expect(held.asked).toBe(1));
    // The name field turns, and tells a screen reader that it is busy.
    expect(screen.getByLabelText('loading')).toBeInTheDocument();
    expect(choice('Candidate Name')).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    // A name was entered.
    const ask = await screen.findByRole('dialog', { name: 'Leave without saving?' });
    await userEvent.click(within(ask).getByRole('button', { name: 'Leave' }));
    await waitFor(() => expect(page()).toBe('/'));
    await held.answer();
    expect(page()).toBe('/');
    expect(screen.queryByRole('dialog', { name: 'Leave without saving?' })).not.toBeInTheDocument();
  });

  it('R12: follows only the last pick when one picked as closed is picked again while loaded again', async () => {
    const { router } = await open();
    const pushed: string[] = [];
    router.subscribe(({ historyAction, location }) => {
      if (historyAction === NavigationType.Push) pushed.push(location.pathname + location.search);
    });
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    const held = holdCandidates();
    await userEvent.click(await findOption(/^Ivy · /));
    await waitFor(() => expect(held.asked).toBe(1));
    await userEvent.click(choice('Candidate Name'));
    await userEvent.click(await findOption(/^Ivy · /));
    await held.answer();
    expect(await screen.findByText('Reopen this candidate to schedule a meeting')).toBeInTheDocument();
    expect(pushed).toEqual([`/meetings/new?candidateId=${idOf('Ivy')}`]);
  });

  it.each([
    ['with', 'Round 2'],
    ['without', ''],
  ])('R12: leaves for where the user chose, %s something about the meeting, when one picked as closed is still closed', async (_, title) => {
    const { router } = await open();
    const where = () => router.state.location.pathname + router.state.location.search;
    if (title) await userEvent.type(field('Title'), title);
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    const found = await findOption(/^Ivy · /);
    const held = holdCandidates();
    await userEvent.click(found);
    await waitFor(() => expect(held.asked).toBe(1));
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    const ask = within(await screen.findByRole('dialog', { name: 'Leave without saving?' }));
    await held.answer();
    // Still asking about going back, not about the page of the candidate
    expect(screen.getByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
    expect(where()).toBe('/meetings/new');
    await userEvent.click(ask.getByRole('button', { name: 'Leave' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it.each([
    ['with', 'Round 2'],
    ['without', ''],
  ])('R12: goes to Login without asking or a detour, %s something about the meeting, when the session ended before one picked as closed loaded again (SPEC 4)', async (_, title) => {
    const { router } = await open();
    const went: string[] = [];
    router.subscribe(({ location }) => went.push(location.pathname + location.search));
    // Also a dialog that is gone again by the time the page has settled
    let asked = false;
    const watch = new MutationObserver(() => {
      if (screen.queryByRole('dialog', { name: 'Leave without saving?' })) asked = true;
    });
    watch.observe(document.body, { childList: true, subtree: true });
    if (title) await userEvent.type(field('Title'), title);
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    const found = await findOption(/^Ivy · /);
    signInAs(null);
    await userEvent.click(found);
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    watch.disconnect();
    expect(went.filter((place) => place.includes('candidateId'))).toEqual([]);
    expect(asked).toBe(false);
  });

  it('R12: cannot book while one picked as closed loads again, and then books them', async () => {
    const bodies = recordBookings();
    const { currentPath } = await open();
    await fillMeeting();
    await userEvent.type(field('Candidate Email'), 'nina@example.com');
    await pick('Position', 'QA Engineer');
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    const found = await findOption(/^Ivy · /);
    const ivy = reopen('Ivy');
    const held = holdCandidates();
    await userEvent.click(found);
    await waitFor(() => expect(held.asked).toBe(1));
    expect(submitButton()).toBeDisabled();
    await held.answer();
    await waitFor(() => expect(field('Candidate Email')).toHaveValue('ivy@example.com'));
    expect(submitButton()).toBeEnabled();
    expect(choice('Candidate Name')).not.toHaveAttribute('aria-busy', 'true');
    await userEvent.click(submitButton());
    await waitFor(() => expect(currentPath()).toBe(`/candidates/${ivy.id}`));
    expect(bodies).toEqual([expect.objectContaining({ candidateId: ivy.id })]);
  });

  it('R12: asks when Back goes to the form of one who was closed when picked and reopened just after', async () => {
    const { router } = await open();
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    const found = await findOption(/^Ivy · /);
    const ivy = db.candidates.find((candidate) => candidate.name === 'Ivy');
    if (!ivy) throw new Error('No Ivy');
    // Someone reopens Ivy right after the form has loaded her again.
    let answers = 0;
    server.events.on('response:mocked', ({ request }) => {
      if (new URL(request.url).pathname === `/api/candidates/${ivy.id}` && (answers += 1) === 1) ivy.outcome = 'IN_PROGRESS';
    });
    await userEvent.click(found);
    await waitFor(() => expect(router.state.location.search).toBe(`?candidateId=${ivy.id}`));
    // The form of her next round, which knows her email once it has loaded her. Until then React may still show the form
    // where her name was typed, which would ask before going to another page.
    await waitFor(() => expect(field('Candidate Email')).toHaveValue('ivy@example.com'));
    await act(() => router.navigate('/meetings/new'));
    await waitFor(() => expect(choice('Candidate Name')).toHaveValue(''));
    await userEvent.type(choice('Candidate Name'), 'Nina');
    act(() => void router.navigate(-1));
    expect(await screen.findByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
  });

  it('R12: asks first when something about the meeting was entered, and keeps it all on Stay', async () => {
    const { currentPath } = await open();
    await userEvent.type(field('Title'), 'Round 2');
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    await userEvent.click(await findOption(/^Ivy · /));
    let ask = within(await screen.findByRole('dialog', { name: 'Leave without saving?' }));
    await userEvent.click(ask.getByRole('button', { name: 'Stay' }));
    await noDialog();
    expect(currentPath()).toBe('/meetings/new');
    expect(field('Title')).toHaveValue('Round 2');
    expect(choice('Candidate Name')).toHaveValue('Ivy');
    expect(screen.queryByText('Reopen this candidate to schedule a meeting')).not.toBeInTheDocument();
    await userEvent.click(choice('Candidate Name'));
    const found = await findOption(/^Ivy · /);
    const held = holdCandidates();
    await userEvent.click(found);
    await waitFor(() => expect(held.asked).toBe(1));
    // It asks once it knows that she is still closed, not while she is loaded again.
    expect(screen.queryByRole('dialog', { name: 'Leave without saving?' })).not.toBeInTheDocument();
    await held.answer();
    ask = within(await screen.findByRole('dialog', { name: 'Leave without saving?' }));
    await userEvent.click(ask.getByRole('button', { name: 'Leave' }));
    expect(await screen.findByText('Reopen this candidate to schedule a meeting')).toBeInTheDocument();
    expect(currentPath()).toBe(`/candidates/${idOf('Ivy')}`);
  });

  it('starts over with a new candidate when the name is changed after choosing one', async () => {
    await open();
    await userEvent.type(choice('Candidate Name'), 'ali');
    await userEvent.click(await findOption(ALICE));
    await userEvent.type(choice('Candidate Name'), 'x');
    expect(choice('Candidate Name')).toHaveValue('Alicex');
    expect(field('Candidate Email')).toBeEnabled();
    expect(field('Candidate Email')).toHaveValue('');
    expect(choice('Position')).toBeEnabled();
  });

  it('R14: says whose email it is and can use that candidate, without losing the rest', async () => {
    const bodies = recordBookings();
    await open();
    await fillNewCandidate();
    await userEvent.clear(field('Candidate Email'));
    await userEvent.type(field('Candidate Email'), 'ALICE@example.com');
    await fillMeeting();
    await userEvent.type(field('Title'), 'Round 3');
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Candidate Email'))).toContain('This email belongs to Alice (Software Engineer).'));
    await userEvent.click(screen.getByRole('button', { name: 'Use this candidate' }));
    expect(choice('Candidate Name')).toHaveValue('Alice');
    expect(field('Candidate Email')).toHaveValue('alice@example.com');
    expect(errorOf(field('Candidate Email'))).toBe('');
    expect(field('Title')).toHaveValue('Round 3');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    // The button is gone, so the keyboard goes on at the next field.
    expect(field('Title')).toHaveFocus();
    await userEvent.click(submitButton());
    expect(await screen.findByText('Meeting booked')).toBeInTheDocument();
    expect(bodies[1]).toMatchObject({ candidateId: ids.alice, title: 'Round 3' });
  });

  it('R14: keeps the candidate of Use this candidate when one picked as closed before it was loaded again', async () => {
    const { router } = await open();
    await fillNewCandidate();
    await userEvent.clear(field('Candidate Email'));
    await userEvent.type(field('Candidate Email'), 'alice@example.com');
    await fillMeeting();
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Candidate Email'))).toContain('This email belongs to Alice (Software Engineer).'));
    await userEvent.clear(choice('Candidate Name'));
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    await waitFor(() => expect(choice('Candidate Name')).toHaveAttribute('aria-expanded', 'true'));
    const found = await findOption(/^Ivy · /);
    const held = holdCandidates();
    await userEvent.click(found, { pointerEventsCheck: 0 });
    await waitFor(() => expect(held.asked).toBe(1));
    await userEvent.click(screen.getByRole('button', { name: 'Use this candidate' }));
    expect(choice('Candidate Name')).toHaveValue('Alice');
    await held.answer();
    // Neither gone to the page of Ivy nor asked about going there
    expect(router.state.location.pathname + router.state.location.search).toBe('/meetings/new');
    expect(screen.queryByRole('dialog', { name: 'Leave without saving?' })).not.toBeInTheDocument();
    expect(choice('Candidate Name')).toHaveValue('Alice');
    expect(field('Candidate Email')).toHaveValue('alice@example.com');
  });

  it('R14: shows the outcome instead of the button when that candidate is closed', async () => {
    await open();
    await fillNewCandidate();
    await userEvent.clear(field('Candidate Email'));
    await userEvent.type(field('Candidate Email'), 'ivy@example.com');
    await fillMeeting();
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Candidate Email'))).toContain('This email belongs to Ivy (Software Engineer).'));
    expect(errorOf(field('Candidate Email'))).toContain('Passed');
    expect(screen.queryByRole('button', { name: 'Use this candidate' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View candidate' })).toBeInTheDocument();
    await userEvent.type(field('Candidate Email'), 'x');
    expect(errorOf(field('Candidate Email'))).toBe('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('R14: opens the page of the closed candidate whose email it is, after asking about the meeting', async () => {
    const { currentPath } = await open();
    await fillNewCandidate();
    await userEvent.clear(field('Candidate Email'));
    await userEvent.type(field('Candidate Email'), 'ivy@example.com');
    await fillMeeting();
    await userEvent.click(submitButton());
    await userEvent.click(await screen.findByRole('button', { name: 'View candidate' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Leave without saving?' })).getByRole('button', { name: 'Leave' }));
    expect(await screen.findByText('Reopen this candidate to schedule a meeting')).toBeInTheDocument();
    expect(currentPath()).toBe(`/candidates/${idOf('Ivy')}`);
  });

  it('R14: forgets whose email it was when another candidate is chosen from the list', async () => {
    await open();
    await fillNewCandidate();
    await userEvent.clear(field('Candidate Email'));
    await userEvent.type(field('Candidate Email'), 'alice@example.com');
    await fillMeeting();
    await userEvent.click(submitButton());
    await screen.findByRole('button', { name: 'Use this candidate' });
    await userEvent.clear(choice('Candidate Name'));
    await userEvent.type(choice('Candidate Name'), 'chai');
    await waitFor(() => expect(choice('Candidate Name')).toHaveAttribute('aria-expanded', 'true'));
    await userEvent.click(await findOption(/^Chai ·/), { pointerEventsCheck: 0 });
    expect(field('Candidate Email')).toHaveValue('chai@example.com');
    expect(errorOf(field('Candidate Email'))).toBe('');
  });

  it('can try again when the candidates cannot be loaded', async () => {
    await open();
    server.use(http.get('/api/candidates', () => HttpResponse.error()));
    await userEvent.type(choice('Candidate Name'), 'ali');
    expect(await screen.findByText("Couldn't load candidates")).toBeInTheDocument();
    server.resetHandlers();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByText("Couldn't load candidates")).not.toBeInTheDocument());
    expect(choice('Candidate Name')).toHaveFocus();
    expect(choice('Candidate Name')).toHaveValue('ali');
  });

  it('can choose a candidate with the keyboard, without sending the form', async () => {
    const bodies = recordBookings();
    await open();
    await userEvent.type(choice('Candidate Name'), 'ali');
    await findOption(ALICE);
    // antd still reads keyCode, which user-event leaves out.
    fireEvent.keyDown(choice('Candidate Name'), { key: 'ArrowDown', keyCode: 40 });
    fireEvent.keyDown(choice('Candidate Name'), { key: 'Enter', keyCode: 13 });
    expect(field('Candidate Email')).toHaveValue('alice@example.com');
    expect(errorOf(field('Date'))).toBe('');
    expect(bodies).toEqual([]);
  });

  it('shows why the second try failed, also when the email was not changed', async () => {
    await open();
    await fillNewCandidate();
    await userEvent.clear(field('Candidate Email'));
    await userEvent.type(field('Candidate Email'), 'alice@example.com');
    await fillMeeting();
    await userEvent.click(submitButton());
    await screen.findByRole('button', { name: 'Use this candidate' });
    server.use(http.post('/api/meetings', () => HttpResponse.error(), { once: true }));
    await userEvent.click(submitButton());
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
  });

  it('has the candidate of "Schedule Next Round" chosen already', async () => {
    await open(`/meetings/new?candidateId=${ids.alice}`);
    expect(choice('Candidate Name')).toHaveValue('Alice');
    expect(field('Candidate Email')).toHaveValue('alice@example.com');
    expect(field('Candidate Email')).toBeDisabled();
    expect(screen.getByTitle('Software Engineer')).toBeInTheDocument();
  });

  it('R12: opens the page of a closed candidate instead, and says why', async () => {
    signInAs(ids.recruiter);
    const ivy = idOf('Ivy');
    const { currentPath, router } = renderApp(`/meetings/new?candidateId=${ivy}`);
    expect(await screen.findByText('Reopen this candidate to schedule a meeting')).toBeInTheDocument();
    expect(currentPath()).toBe(`/candidates/${ivy}`);
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('shows Not Found for a candidate that does not exist', async () => {
    signInAs(ids.recruiter);
    renderApp('/meetings/new?candidateId=00000000-0000-4000-8000-000000000000');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});

describe('interviewers and time (SPEC 4.3)', () => {
  it('offers every active user, by name or email, and no status before the time is known', async () => {
    await open();
    await userEvent.click(choice('Interviewers'));
    for (const option of ['Dan · dan@example.com', 'Demo Recruiter · recruiter@example.com', 'Mia · mia@example.com', 'Ploy · ploy@example.com']) {
      expect(await findOption(option)).toBeInTheDocument();
    }
    // Nok waits for approval.
    expect(screen.queryByTitle(/^Nok/)).not.toBeInTheDocument();
    await userEvent.type(choice('Interviewers'), 'mia@');
    await waitFor(() => expect(screen.queryByTitle(/^Dan/)).not.toBeInTheDocument());
    await userEvent.click(await findOption('Mia · mia@example.com'));
    expect(screen.getByTitle('Mia')).toBeInTheDocument();
  });

  it('searches in the names and emails only, not in the status', async () => {
    await open();
    await setWhen({ Date: 'Dec 20, 2026', Start: '10:00 AM', End: '11:00 AM' });
    await userEvent.click(choice('Interviewers'));
    await findOption('Ploy · ploy@example.com · Available');
    await userEvent.type(choice('Interviewers'), 'ava');
    await waitFor(() => expect(screen.queryByTitle(/Available$/)).not.toBeInTheDocument());
  });

  it('R8: shows who is available at that time, and does not let a busy one be chosen', async () => {
    await open();
    // Dan and Mia meet Alice from 10 to 11.
    await setWhen({ Date: 'Dec 18, 2026', Start: '10:30 AM', End: '11:30 AM' });
    await userEvent.click(choice('Interviewers'));
    await userEvent.click(await findOption('Dan · dan@example.com · Busy'));
    await userEvent.click(await findOption('Ploy · ploy@example.com · Available'));
    expect(screen.getByTitle('Ploy')).toBeInTheDocument();
    expect(screen.queryByTitle(/^Dan( is busy at this time)?$/)).not.toBeInTheDocument();
  });

  it('R8: says that it checks who is free at a new time, lets nobody new be chosen meanwhile, and keeps those chosen removable (SPEC 4.3)', async () => {
    await open();
    await setWhen({ Date: 'Dec 18, 2026', Start: '1:00 PM', End: '2:00 PM' });
    await pick('Interviewers', 'Ploy · ploy@example.com · Available');
    let answer = () => {};
    const gate = new Promise<void>((resolve) => (answer = resolve));
    let asked = false;
    server.use(
      http.get('/api/interviewers', async ({ request }) => {
        if (!new URL(request.url).searchParams.has('startAt')) return;
        asked = true;
        await gate;
      }),
    );
    // Dan and Mia meet Alice from 10 to 11.
    await setWhen({ Start: '10:00 AM', End: '11:00 AM' });
    await waitFor(() => expect(asked).toBe(true));
    await userEvent.click(choice('Interviewers'));
    await userEvent.click(await findOption('Dan · dan@example.com · Checking'));
    expect(screen.queryByTitle(/^Dan( is busy at this time)?$/)).not.toBeInTheDocument();
    // Taken out from the list, where a chosen one is ticked
    await userEvent.click(await findOption('Ploy · ploy@example.com · Checking'));
    await waitFor(() => expect(screen.queryByTitle('Ploy')).not.toBeInTheDocument());
    answer();
    await userEvent.click(await findOption('Dan · dan@example.com · Busy'));
    expect(screen.queryByTitle(/^Dan( is busy at this time)?$/)).not.toBeInTheDocument();
    await userEvent.click(await findOption('Ploy · ploy@example.com · Available'));
    expect(screen.getByTitle('Ploy')).toBeInTheDocument();
  });

  it('names the Remove buttons of two chosen interviewers with the same name apart by their email, and takes out the right one (SPEC 4.3)', async () => {
    const dan = db.users.find(({ id }) => id === ids.dan);
    if (!dan) throw new Error('No Dan');
    db.users.push({ ...dan, id: 'other-dan', email: 'dan.k@example.com' });
    const bodies = recordBookings();
    await open();
    await fillNewCandidate();
    await fillMeeting();
    await pick('Interviewers', 'Dan · dan@example.com · Available');
    await pick('Interviewers', 'Dan · dan.k@example.com · Available');
    expect(screen.getAllByTitle('Dan')).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Remove Dan · dan.k@example.com' }));
    expect(screen.getAllByTitle('Dan')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Remove Dan · dan@example.com' })).toBeInTheDocument();
    await userEvent.click(submitButton());
    expect(await screen.findByText('Meeting booked')).toBeInTheDocument();
    expect(bodies).toEqual([expect.objectContaining({ interviewerIds: [ids.dan] })]);
  });

  it('warns at the name when a chosen interviewer is busy at a new time', async () => {
    await open();
    await setWhen({ Date: 'Dec 18, 2026', Start: '1:00 PM', End: '2:00 PM' });
    await pick('Interviewers', 'Dan · dan@example.com · Available');
    expect(screen.getByTitle('Dan')).toBeInTheDocument();
    await setWhen({ Start: '10:00 AM', End: '11:00 AM' });
    expect(await screen.findByTitle('Dan is busy at this time')).toHaveTextContent('Dan · Busy');
    // It can still be taken out.
    await userEvent.click(screen.getByRole('button', { name: 'Remove Dan · dan@example.com' }));
    expect(screen.queryByTitle('Dan is busy at this time')).not.toBeInTheDocument();
  });

  it('can try again when the interviewers cannot be loaded', async () => {
    server.use(http.get('/api/interviewers', () => HttpResponse.error(), { once: true }));
    await open();
    expect(await screen.findByText("Couldn't load interviewers")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByText("Couldn't load interviewers")).not.toBeInTheDocument());
    await userEvent.click(choice('Interviewers'));
    expect(await findOption('Dan · dan@example.com')).toBeInTheDocument();
  });

  it('R3: says at the time that the candidate is busy, and keeps everything', async () => {
    await open(`/meetings/new?candidateId=${ids.alice}`);
    await setWhen({ Date: 'Dec 18, 2026', Start: '10:30 AM', End: '11:30 AM' });
    await pick('Meeting Type', 'Zoom');
    await userEvent.type(field('Notes'), 'Keep me');
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Start'))).toBe('Alice already has a meeting at this time.'));
    expect(field('End')).toHaveAttribute('aria-invalid', 'true');
    expect(field('Notes')).toHaveValue('Keep me');
    expect(field('Start')).toHaveValue('10:30 AM');
    await setWhen({ Date: 'Dec 20, 2026' });
    await waitFor(() => expect(errorOf(field('Start'))).toBe(''));
    expect(field('End')).not.toHaveAttribute('aria-invalid', 'true');
    await userEvent.click(submitButton());
    expect(await screen.findByText('Meeting booked')).toBeInTheDocument();
  });

  it('clears the mark at the end when the next try fails for another reason', async () => {
    await open(`/meetings/new?candidateId=${ids.alice}`);
    await setWhen({ Date: 'Dec 18, 2026', Start: '10:30 AM', End: '11:30 AM' });
    await pick('Meeting Type', 'Zoom');
    await userEvent.click(submitButton());
    await waitFor(() => expect(field('End')).toHaveAttribute('aria-invalid', 'true'));
    server.use(http.post('/api/meetings', () => HttpResponse.error(), { once: true }));
    await userEvent.click(submitButton());
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(field('End')).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('R3: forgets that the candidate is busy when another one is chosen', async () => {
    await open(`/meetings/new?candidateId=${ids.alice}`);
    await setWhen({ Date: 'Dec 18, 2026', Start: '10:30 AM', End: '11:30 AM' });
    await pick('Meeting Type', 'Zoom');
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Start'))).toBe('Alice already has a meeting at this time.'));
    await userEvent.clear(choice('Candidate Name'));
    await userEvent.type(choice('Candidate Name'), 'chai');
    await userEvent.click(await findOption(/^Chai ·/));
    expect(errorOf(field('Start'))).toBe('');
    expect(field('End')).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('R8: names every interviewer who got booked by someone else in the meantime', async () => {
    await open();
    await fillNewCandidate();
    await fillMeeting();
    await pick('Interviewers', /^Dan · .* Available$/);
    await userEvent.click(await findOption(/^Mia · .* Available$/));
    const other = db.meetings[0];
    if (other) Object.assign(other, { startAt: '2026-12-20T03:00:00.000Z', endAt: '2026-12-20T04:00:00.000Z' });
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Start'))).toContain('Dan is busy at this time.'));
    expect(errorOf(field('Start'))).toContain('Mia is busy at this time.');
    // The list knows it now as well.
    expect(await screen.findByTitle('Dan is busy at this time')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Dan · dan@example.com' }));
    expect(errorOf(field('Start'))).toBe('');
  });

  it('explains an overlap whose names are not known any more (SPEC 8)', async () => {
    await open();
    await fillNewCandidate();
    await fillMeeting();
    server.use(
      http.post('/api/meetings', () => HttpResponse.json({ error: { code: 'INTERVIEWER_OVERLAP', message: 'raw' } }, { status: 409 })),
    );
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(field('Start'))).toBe('Some interviewers are busy at this time.'));
  });
});

describe('a booking that cannot be saved (SPEC 4.3)', () => {
  it('says so above the button, keeps everything and can be sent again', async () => {
    await open();
    await fillNewCandidate();
    await fillMeeting();
    server.use(http.post('/api/meetings', () => HttpResponse.error(), { once: true }));
    await userEvent.click(submitButton());
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
    expect(choice('Candidate Name')).toHaveValue('Nina');
    await userEvent.click(submitButton());
    expect(await screen.findByText('Meeting booked')).toBeInTheDocument();
  });

  it('shows a message of the API at the field it is about', async () => {
    await open();
    await fillNewCandidate();
    await fillMeeting();
    const details = [
      { field: 'candidate.name', message: 'Name problem.' },
      { field: 'candidate.email', message: 'Email problem.' },
      { field: 'title', message: 'Title problem.' },
      { field: 'endAt', message: 'End problem.' },
      { field: 'interviewerIds', message: 'Ploy cannot be picked as an interviewer.' },
      { field: 'description', message: 'Notes problem.' },
    ];
    server.use(
      http.post('/api/meetings', () => HttpResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'raw', details } }, { status: 400 })),
    );
    await userEvent.click(submitButton());
    await waitFor(() => expect(errorOf(choice('Candidate Name'))).toBe('Name problem.'));
    expect(errorOf(field('Candidate Email'))).toBe('Email problem.');
    expect(errorOf(field('Title'))).toBe('Title problem.');
    expect(errorOf(field('End'))).toBe('End problem.');
    expect(errorOf(choice('Interviewers'))).toContain('Ploy cannot be picked as an interviewer.');
    expect(errorOf(field('Notes'))).toBe('Notes problem.');
    // Each message goes once its field changes.
    await userEvent.type(field('Title'), 'x');
    expect(errorOf(field('Title'))).toBe('');
    await userEvent.type(field('Notes'), 'x');
    expect(errorOf(field('Notes'))).toBe('');
    await pick('Interviewers', /^Dan ·/);
    expect(errorOf(choice('Interviewers'))).toBe('');
  });

  it('R12: keeps everything when the candidate was closed by someone else in the meantime', async () => {
    const { currentPath } = await open(`/meetings/new?candidateId=${ids.alice}`);
    await fillMeeting();
    await userEvent.type(field('Notes'), 'Keep me');
    const alice = db.candidates.find(({ id }) => id === ids.alice);
    if (alice) alice.outcome = 'PASSED';
    await userEvent.click(submitButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('This candidate already has a final outcome.');
    // Time for a reload that would replace the form.
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    expect(field('Notes')).toHaveValue('Keep me');
    expect(currentPath()).toBe(`/meetings/new?candidateId=${ids.alice}`);
  });

  it('is sent once, however often the button is pressed', async () => {
    const bodies = recordBookings();
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    await open();
    await fillNewCandidate();
    await fillMeeting();
    server.use(http.post('/api/meetings', async () => { await gate; }));
    const button = submitButton();
    // Faster than React can show that the button is loading
    await act(async () => {
      for (let press = 0; press < 5; press++) {
        button.click();
        for (let tick = 0; tick < 200; tick++) await Promise.resolve();
      }
    });
    await waitFor(() => expect(bodies.length).toBeGreaterThan(0));
    await userEvent.click(button);
    answer();
    expect(await screen.findByText('Meeting booked')).toBeInTheDocument();
    expect(bodies).toHaveLength(1);
  });
});

describe('a server that is waking up (SPEC 10)', () => {
  /** Never answers, as a server that takes a minute */
  const wait = () => new Promise<never>(() => {});
  const waking = 'Waking up the server, this can take about a minute';

  it('is mentioned at the interviewers', async () => {
    server.use(http.get('/api/interviewers', wait));
    await open();
    expect(screen.queryByText(waking)).not.toBeInTheDocument();
    expect(await screen.findByText(waking)).toBeInTheDocument();
  });

  it('is mentioned above the button while saving', async () => {
    await open();
    await fillNewCandidate();
    await fillMeeting();
    server.use(http.post('/api/meetings', wait));
    await userEvent.click(submitButton());
    expect(await screen.findByText(waking)).toBeInTheDocument();
  });

  it('is not mentioned any more once the booking has failed, which is not sent again by itself', async () => {
    await open();
    await fillNewCandidate();
    await fillMeeting();
    const bodies = recordBookings();
    server.use(http.post('/api/meetings', () => new HttpResponse(null, { status: 503 })));
    await userEvent.click(submitButton());
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
    expect(screen.queryByText(waking)).not.toBeInTheDocument();
    expect(bodies).toHaveLength(1);
    expect(field('Candidate Email')).toHaveValue('nina@example.com');
  });

  it('is not mentioned for interviewers that it has stopped asking for, while who is free is asked', async () => {
    const isAboutTimes = (request: Request) => new URL(request.url).searchParams.has('startAt');
    let refuse = () => {};
    const gate = new Promise<void>((resolve) => { refuse = resolve; });
    server.use(http.get('/api/interviewers', async ({ request }) => {
      if (isAboutTimes(request)) return wait();
      await gate;
      return new HttpResponse(null, { status: 503 });
    }));
    await open();
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
    refuse();
    for (let second = 0; second < 120 && !screen.queryByText("Couldn't load interviewers"); second += 1) {
      await act(() => vi.advanceTimersByTimeAsync(1_000));
    }
    expect(screen.getByText("Couldn't load interviewers")).toBeInTheDocument();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T03:00:00Z') });
    const asked: string[] = [];
    server.events.on('request:start', ({ request }) => void (isAboutTimes(request) && asked.push(request.url)));
    await setWhen({ Date: 'Dec 20, 2026', Start: '10:00 AM', End: '11:00 AM' });
    await waitFor(() => expect(asked).toHaveLength(1));
    expect(screen.queryByText(waking)).not.toBeInTheDocument();
    expect(screen.getByText("Couldn't load interviewers")).toBeInTheDocument();
  });

  it('is mentioned when who is free has to wait for it, although the interviewers failed for another reason', async () => {
    server.use(http.get('/api/interviewers', ({ request }) =>
      new URL(request.url).searchParams.has('startAt')
        ? new HttpResponse(null, { status: 503 })
        : HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x' } }, { status: 500 })));
    await open();
    await screen.findByText("Couldn't load interviewers");
    await setWhen({ Date: 'Dec 20, 2026', Start: '10:00 AM', End: '11:00 AM' });
    // Right away, not after 5 seconds
    expect(await screen.findByText(waking, undefined, { timeout: 3_000 })).toBeInTheDocument();
  });

  it('is mentioned while one picked as closed loads again, which is tried again by itself', async () => {
    await open();
    await userEvent.type(choice('Candidate Name'), 'Ivy');
    const found = await findOption(/^Ivy · /);
    reopen('Ivy');
    server.use(http.get('/api/candidates/:id', () => new HttpResponse(null, { status: 503 }), { once: true }));
    await userEvent.click(found);
    expect(await screen.findByText(waking)).toBeInTheDocument();
    await waitFor(() => expect(field('Candidate Email')).toHaveValue('ivy@example.com'));
    expect(screen.queryByText(waking)).not.toBeInTheDocument();
  });

  it('is mentioned at the name while searching', async () => {
    await open();
    server.use(http.get('/api/candidates', wait));
    await userEvent.type(choice('Candidate Name'), 'ali');
    expect(await screen.findByText(waking)).toBeInTheDocument();
  });
});

describe('leaving the form (SPEC 4, every page)', () => {
  const leave = () => userEvent.click(screen.getByRole('link', { name: 'Meetings' }));

  it('asks first when something was entered', async () => {
    const { currentPath } = await open();
    await userEvent.type(field('Title'), 'Round 2');
    await leave();
    let dialog = within(await screen.findByRole('dialog', { name: 'Leave without saving?' }));
    expect(dialog.getByText('What you entered will be lost.')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Stay' }));
    await noDialog();
    expect(currentPath()).toBe('/meetings/new');
    expect(field('Title')).toHaveValue('Round 2');
    await leave();
    dialog = within(await screen.findByRole('dialog', { name: 'Leave without saving?' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Leave' }));
    expect(await screen.findByRole('heading', { name: 'Upcoming Meetings', level: 1 })).toBeInTheDocument();
  });

  it('asks also when only the candidate was entered', async () => {
    const { currentPath } = await open();
    await userEvent.type(choice('Candidate Name'), 'Nina');
    await leave();
    expect(await screen.findByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
    expect(currentPath()).toBe('/meetings/new');
  });

  it('can book another meeting while the first one is still being sent, and tells about both', async () => {
    const bodies = recordBookings();
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    server.use(http.post('/api/meetings', async () => { await gate; }, { once: true }));
    const { router } = await open();
    await fillNewCandidate();
    await fillMeeting();
    await userEvent.click(submitButton());
    await waitFor(() => expect(bodies).toHaveLength(1));
    await leave();
    await userEvent.click(await screen.findByRole('button', { name: 'Leave' }));
    await screen.findByRole('heading', { name: 'Upcoming Meetings', level: 1 });
    await act(() => router.navigate(`/meetings/new?candidateId=${ids.alice}`));
    await screen.findByRole('heading', { name: 'Schedule a New Meeting', level: 1 });
    await fillMeeting();
    await userEvent.click(submitButton());
    expect(await screen.findByText('Meeting booked')).toBeInTheDocument();
    expect(bodies).toHaveLength(2);
    answer();
    await waitFor(() => expect(screen.getAllByText('Meeting booked')).toHaveLength(2));
  });

  it('warns before the tab is closed, only when something was entered', async () => {
    await open();
    const close = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(close()).toBe(false);
    await userEvent.type(field('Title'), 'Round 2');
    expect(close()).toBe(true);
  });

  it('does not ask when nothing was entered, also with a candidate chosen by the link', async () => {
    await open(`/meetings/new?candidateId=${ids.alice}`);
    await leave();
    expect(await screen.findByRole('heading', { name: 'Upcoming Meetings', level: 1 })).toBeInTheDocument();
  });

  it('does not stop a logout', async () => {
    await open();
    await userEvent.type(field('Title'), 'Round 2');
    await userEvent.click(await logoutButton());
    expect(await screen.findByRole('button', { name: 'Login' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('goes to Login without asking when the session has expired', async () => {
    await open();
    await fillNewCandidate();
    await fillMeeting();
    signInAs(null);
    await userEvent.click(submitButton());
    expect(await screen.findByText('Your session has expired')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('goes back to where the user came from', async () => {
    signInAs(ids.recruiter);
    const { router, currentPath } = renderApp('/?view=history&mine=false');
    await screen.findByRole('heading', { name: 'Meeting History' });
    await act(() => router.navigate('/meetings/new'));
    await userEvent.click(await screen.findByRole('button', { name: 'Back' }));
    await waitFor(() => expect(currentPath()).toBe('/?view=history&mine=false'));
  });

  it.each([
    ['/meetings/new', '/?mine=false'],
    [`/meetings/new?candidateId=${ids.alice}`, `/candidates/${ids.alice}`],
  ])('goes back from a direct link %s to %s', async (path, target) => {
    const { currentPath } = await open(path);
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(currentPath()).toBe(target));
  });
});
