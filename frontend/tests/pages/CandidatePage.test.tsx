import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { db, ids, signInAs } from '../../src/mocks/db';
import { card, cardIn, dialog, idOf, meetingOf, NEXT, openCandidate, PAST, RUNNING, section, titles } from '../candidate-steps';
import { renderApp, setupMockApi } from '../render-app';
import { stubDevice } from '../system-theme';

const server = setupMockApi();
const serverError = () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'stack trace' } }, { status: 500 });

/** The buttons and links of a card, without the email addresses */
const actionsOf = (title: string) =>
  [...card(title).queryAllByRole('button'), ...card(title).queryAllByRole('link')]
    .map((element) => element.textContent ?? '')
    .filter((text) => !text.includes('@'))
    .sort();

describe('candidate summary (SPEC 4.4)', () => {
  it('shows who the candidate is, with an email address that opens the mail program', async () => {
    await openCandidate();
    expect(screen.getByRole('link', { name: 'alice@example.com' })).toHaveAttribute('href', 'mailto:alice@example.com');
    expect(screen.getByText(/Applied for Software Engineer/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to meetings' })).toHaveAttribute('href', '/');
  });

  it.each([false, true])('names the timezone above the times (SPEC 5, mobile: %s)', async (mobile) => {
    stubDevice({ mobile });
    await openCandidate();
    const note = screen.getByText('Times shown in Asia/Bangkok (GMT+7)');
    const time = screen.getByText('Dec 18, 2026 · 10:00 AM – 11:00 AM');
    expect(note.compareDocumentPosition(time) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows the meetings to come, soonest first, and the past ones, latest first', async () => {
    await openCandidate('Hiro');
    expect(titles(section('Meeting Info'))).toEqual([RUNNING]);
    expect(titles(section('History'))).toEqual(['Hiro – Backend Engineer', 'Phone screen']);
  });

  it.each([false, true])('shows everything about a meeting (mobile: %s)', async (mobile) => {
    stubDevice({ mobile });
    await openCandidate();
    const next = card(NEXT);
    for (const text of ['Confirmed', 'Dec 18, 2026 · 10:00 AM – 11:00 AM', 'Google Meet', /Focus on system design\./]) {
      expect(next.getByText(text)).toBeInTheDocument();
    }
    expect(next.getByText(/Interviewers:/)).toHaveTextContent(/Dan \(dan@example\.com\).*Mia \(mia@example\.com\)/);
    expect(next.getByRole('link', { name: 'mia@example.com' })).toHaveAttribute('href', 'mailto:mia@example.com');
    // Only when there is one
    expect(card(PAST).queryByText(/Notes:/)).not.toBeInTheDocument();
  });

  it('says when nobody is the interviewer yet', async () => {
    await openCandidate('Chai');
    const [first] = section('Meeting Info').getAllByRole('listitem');
    expect(first).toHaveTextContent('No interviewer yet');
  });

  it('shows the feedback of a meeting', async () => {
    await openCandidate();
    const past = card(PAST);
    expect(past.getByText('4 / 5')).toBeInTheDocument();
    expect(past.getByText('Clear answers and tidy code.')).toBeInTheDocument();
    expect(past.getByText('Dan · Dec 14, 2026')).toBeInTheDocument();
  });

  it('says so when there are no meetings', async () => {
    db.meetings = db.meetings.filter((meeting) => meeting.candidateId !== ids.alice);
    await openCandidate();
    expect(section('Meeting Info').getByText('No upcoming meetings')).toBeInTheDocument();
    expect(section('History').getByText('No past meetings')).toBeInTheDocument();
  });

  it('is what "View Details" opens', async () => {
    signInAs(ids.recruiter);
    const { currentPath } = renderApp('/?mine=false&q=alice');
    await userEvent.click((await screen.findAllByRole('link', { name: `View Details: ${NEXT}` }))[0] as HTMLElement);
    expect(await screen.findByRole('heading', { name: 'Alice', level: 1 })).toBeInTheDocument();
    expect(currentPath()).toBe(`/candidates/${ids.alice}`);
  });

  it('shows Not Found for a candidate that does not exist', async () => {
    signInAs(ids.recruiter);
    renderApp('/candidates/00000000-0000-4000-8000-000000000000');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('can try again when the candidate cannot be loaded', async () => {
    signInAs(ids.recruiter);
    server.use(http.get('/api/candidates/:id', serverError));
    renderApp(`/candidates/${ids.alice}`);
    expect(await screen.findByRole('heading', { name: "Couldn't load the candidate" })).toBeInTheDocument();
    server.resetHandlers();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Alice', level: 1 })).toBeInTheDocument();
  });

  it('keeps what it shows when it cannot be loaded again, and says so', async () => {
    const { queryClient } = await openCandidate();
    server.use(http.get('/api/candidates/:id', serverError));
    await act(() => queryClient.invalidateQueries());
    expect(await screen.findByText("Couldn't load the candidate")).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Alice', level: 1 })).toBeInTheDocument();
    server.resetHandlers();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByText("Couldn't load the candidate")).not.toBeInTheDocument());
  });
});

describe('a server that is waking up (SPEC 10)', () => {
  it('is mentioned while the page is loaded again, with the candidate still in view', async () => {
    const { queryClient } = await openCandidate();
    server.use(http.get('/api/candidates/:id', () => new HttpResponse(null, { status: 503 })));
    act(() => void queryClient.invalidateQueries());
    expect(await screen.findByText('Waking up the server, this can take about a minute')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Alice', level: 1 })).toBeInTheDocument();
  });

  it('is mentioned instead of the error of the attempt before', async () => {
    const { queryClient } = await openCandidate();
    server.use(http.get('/api/candidates/:id', serverError));
    await act(() => queryClient.invalidateQueries());
    await screen.findByText("Couldn't load the candidate");
    server.use(http.get('/api/candidates/:id', () => new HttpResponse(null, { status: 503 })));
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Waking up the server, this can take about a minute')).toBeInTheDocument();
    expect(screen.queryByText("Couldn't load the candidate")).not.toBeInTheDocument();
  });
});

describe('who may do what (SPEC 4.4)', () => {
  const ALWAYS = ['Activity', 'Delete', 'Edit Meeting'];
  it.each<[string, string, string, string[]]>([
    ['one to come', 'Alice', NEXT, ['Add to Calendar', 'Cancel Meeting', ...ALWAYS]],
    ['a running one', 'Hiro', RUNNING, ['Add Feedback', 'Add to Calendar', 'Cancel Meeting', ...ALWAYS]],
    ['one that has ended', 'Alice', PAST, ['Add Feedback', ...ALWAYS]],
    ['a cancelled one', 'Alice', 'Called off', ['Activity', 'Delete']],
  ])('a recruiter, with %s', async (_, name, title, actions) => {
    if (title === 'Called off') Object.assign(meetingOf(name, NEXT), { status: 'CANCELLED', title });
    await openCandidate(name);
    expect(actionsOf(title)).toEqual(actions.toSorted());
  });

  it.each<[string, 'dan' | 'mia', string, string, string[]]>([
    ['one to come', 'dan', 'Alice', NEXT, ['Activity', 'Add to Calendar']],
    ['a running one of their own', 'mia', 'Hiro', RUNNING, ['Activity', 'Add Feedback', 'Add to Calendar']],
    ['a running one of somebody else', 'dan', 'Hiro', RUNNING, ['Activity', 'Add to Calendar']],
    ['their own that has ended', 'dan', 'Alice', PAST, ['Activity', 'Add Feedback']],
    ['one of somebody else that has ended', 'mia', 'Alice', PAST, ['Activity']],
    ['their own that was cancelled', 'mia', 'Hiro', 'Called off', ['Activity']],
  ])('an interviewer, with %s', async (_, user, name, title, actions) => {
    if (title === 'Called off') Object.assign(meetingOf(name, RUNNING), { status: 'CANCELLED', title });
    await openCandidate(name, user);
    expect(actionsOf(title)).toEqual(actions);
  });

  it('gives an interviewer no way to change the candidate', async () => {
    await openCandidate('Alice', 'dan');
    expect(screen.queryByRole('combobox', { name: 'Outcome' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit Candidate' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Schedule Next Round' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Notes' })).toBeInTheDocument();
  });

  it('offers the next round only while the candidate is in progress', async () => {
    const { router } = await openCandidate();
    expect(screen.getByRole('link', { name: 'Schedule Next Round' })).toHaveAttribute('href', `/meetings/new?candidateId=${ids.alice}`);
    await act(() => router.navigate(`/candidates/${idOf('Ivy')}`));
    await screen.findByRole('heading', { name: 'Ivy', level: 1 });
    expect(screen.queryByRole('link', { name: 'Schedule Next Round' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Candidate' })).toBeInTheDocument();
  });

  it('follows the clock while the page stays open', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: new Date('2026-12-16T03:00:00Z') });
    await openCandidate('Hiro');
    expect(actionsOf(RUNNING)).toContain('Cancel Meeting');
    // It ends at 10:45.
    act(() => void vi.advanceTimersByTime(46 * 60_000));
    expect(actionsOf(RUNNING)).toEqual(['Activity', 'Add Feedback', 'Delete', 'Edit Meeting']);
  });

  it('links to the edit form and to the calendar file', async () => {
    await openCandidate();
    const { id } = meetingOf('Alice', NEXT);
    expect(card(NEXT).getByRole('link', { name: `Edit Meeting: ${NEXT}` })).toHaveAttribute('href', `/meetings/${id}/edit`);
    const file = card(NEXT).getByRole('link', { name: `Add to Calendar: ${NEXT}` });
    expect(file).toHaveAttribute('href', `/api/meetings/${id}/ics`);
    expect(file).toHaveAttribute('download');
  });
});

describe('the activity of a meeting (SPEC 4.4)', () => {
  const toggle = () => card(NEXT).getByRole('button', { name: /^Activity/ });

  it('is loaded when it is opened, and can be closed', async () => {
    const paths: string[] = [];
    server.events.on('request:start', ({ request }) => void paths.push(new URL(request.url).pathname));
    const meeting = meetingOf('Alice', NEXT);
    meeting.activity.unshift({
      id: 'x',
      action: 'UPDATED',
      createdAt: '2026-12-15T03:00:00.000Z',
      actor: { id: ids.recruiter, name: 'Demo Recruiter' },
      changes: [{ field: 'description', from: null, to: null }],
    });
    await openCandidate();
    expect(paths.some((path) => path.endsWith('/activity'))).toBe(false);
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle());
    expect(await card(NEXT).findByText('Demo Recruiter updated the meeting notes · Dec 15, 2026')).toBeInTheDocument();
    expect(card(NEXT).getByText('Demo Recruiter created the meeting · Dec 13, 2026')).toBeInTheDocument();
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(paths.filter((path) => path.endsWith('/activity'))).toEqual([`/api/meetings/${meeting.id}/activity`]);
    await userEvent.click(toggle());
    expect(card(NEXT).queryByText(/created the meeting/)).not.toBeInTheDocument();
  });

  it('can try again when it cannot be loaded', async () => {
    await openCandidate();
    server.use(http.get('/api/meetings/:id/activity', serverError));
    await userEvent.click(toggle());
    expect(await card(NEXT).findByText("Couldn't load the activity")).toBeInTheDocument();
    server.resetHandlers();
    await userEvent.click(card(NEXT).getByRole('button', { name: 'Try again' }));
    expect(await card(NEXT).findByText(/created the meeting/)).toBeInTheDocument();
  });
});

describe('interview notes (SPEC 4.4)', () => {
  const notes = () => section('Interview Notes');
  const mine = () => notes().getByRole('textbox', { name: 'My notes' });
  const save = () => notes().getByRole('button', { name: 'Save Notes' });

  it('lets everyone edit their own, above those of the others', async () => {
    await openCandidate();
    expect(mine()).toHaveValue('Available to start in February.');
    const other = notes().getByText('Strong in algorithms. Ask about scaling next time.');
    expect(mine().compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(notes().getByText('Dan')).toBeInTheDocument();
    expect(notes().getByText('Dec 15, 2026')).toBeInTheDocument();
    // One text of their own, and none to change those of others
    expect(notes().getAllByRole('textbox')).toHaveLength(1);
    expect(notes().queryByText('Demo Recruiter')).not.toBeInTheDocument();
  });

  it('shows the latest of the others first', async () => {
    db.notes.push({ candidateId: ids.alice, authorId: ids.mia, body: 'Newer', updatedAt: '2026-12-16T02:00:00.000Z' });
    await openCandidate();
    const text = screen.getByRole('region', { name: 'Interview Notes' }).textContent ?? '';
    expect(text.indexOf('Newer')).toBeGreaterThan(0);
    expect(text.indexOf('Newer')).toBeLessThan(text.indexOf('Strong in algorithms'));
  });

  it('saves the notes of the user', async () => {
    await openCandidate('Alice', 'mia');
    expect(mine()).toHaveValue('');
    expect(save()).toBeDisabled();
    await userEvent.type(mine(), 'Ask about testing. ');
    await userEvent.click(save());
    expect(await screen.findByText('Notes saved')).toBeInTheDocument();
    await waitFor(() => expect(mine()).toHaveValue('Ask about testing.'));
    expect(save()).toBeDisabled();
    expect(db.notes.find((note) => note.authorId === ids.mia)).toMatchObject({ candidateId: ids.alice, body: 'Ask about testing.' });
    expect(db.notes).toHaveLength(3);
  });

  it('sends the text without the spaces around it, and keeps what is typed while it is saved', async () => {
    await openCandidate('Alice', 'mia');
    let sent: unknown;
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    server.use(
      http.put('/api/candidates/:id/notes', async ({ request }) => {
        sent = await request.clone().json();
        await gate;
        // Falls through to the mock API.
      }),
    );
    await userEvent.type(mine(), ' First ');
    await userEvent.click(save());
    await waitFor(() => expect(sent).toEqual({ body: 'First' }));
    await userEvent.type(mine(), 'and second');
    answer();
    expect(await screen.findByText('Notes saved')).toBeInTheDocument();
    expect(mine()).toHaveValue(' First and second');
    expect(db.notes.find((note) => note.authorId === ids.mia)).toMatchObject({ body: 'First' });
  });

  it('does not bring back what was deleted while the notes were being saved', async () => {
    await openCandidate();
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    const before = await (await fetch(`/api/candidates/${ids.alice}`)).text();
    server.use(
      http.put('/api/candidates/:id/notes', async () => {
        await gate;
        return new HttpResponse(before, { headers: { 'Content-Type': 'application/json' } });
      }),
    );
    await userEvent.type(mine(), ' Draft');
    await userEvent.click(save());
    await userEvent.click(card(PAST).getByRole('button', { name: /^Delete/ }));
    await userEvent.click((await dialog('Delete this meeting?')).getByRole('button', { name: 'Delete' }));
    expect(await section('History').findByText('No past meetings')).toBeInTheDocument();
    answer();
    expect(await screen.findByText('Notes saved')).toBeInTheDocument();
    await waitFor(() => expect(section('History').getByText('No past meetings')).toBeInTheDocument());
  });

  it('deletes the notes when the text is emptied', async () => {
    await openCandidate();
    await userEvent.clear(mine());
    await userEvent.click(save());
    expect(await screen.findByText('Notes deleted')).toBeInTheDocument();
    expect(db.notes.some((note) => note.authorId === ids.recruiter)).toBe(false);
  });

  it('keeps the text when it cannot be saved', async () => {
    await openCandidate();
    server.use(http.put('/api/candidates/:id/notes', serverError));
    await userEvent.type(mine(), ' Or March.');
    await userEvent.click(save());
    expect(await notes().findByText('Something went wrong. Please try again.')).toBeInTheDocument();
    expect(mine()).toHaveValue('Available to start in February. Or March.');
    expect(save()).toBeEnabled();
  });

  it('keeps what was typed while the page loads its data again or something else is saved', async () => {
    const { queryClient } = await openCandidate();
    await userEvent.type(mine(), ' Draft');
    await act(() => queryClient.invalidateQueries());
    await userEvent.click(card(PAST).getByRole('button', { name: /^Delete/ }));
    await userEvent.click((await dialog('Delete this meeting?')).getByRole('button', { name: 'Delete' }));
    await screen.findByText('Meeting deleted');
    expect(mine()).toHaveValue('Available to start in February. Draft');
  });

  it('asks before the page is left with notes that are not saved', async () => {
    const { currentPath } = await openCandidate();
    await userEvent.type(mine(), ' Draft');
    await userEvent.click(cardIn(section('Meeting Info'), NEXT).getByRole('link', { name: /^Edit Meeting/ }));
    await userEvent.click((await dialog('Leave without saving?')).getByRole('button', { name: 'Leave' }));
    expect(await screen.findByRole('heading', { name: 'Edit Meeting' })).toBeInTheDocument();
    expect(currentPath()).toMatch(/\/edit$/);
  });

  it('does not take the notes for one candidate to the page of another', async () => {
    const { router } = await openCandidate();
    await userEvent.type(mine(), ' Draft');
    act(() => void router.navigate(`/candidates/${idOf('Ivy')}`));
    await userEvent.click((await dialog('Leave without saving?')).getByRole('button', { name: 'Leave' }));
    await screen.findByRole('heading', { name: 'Ivy', level: 1 });
    expect(mine()).toHaveValue('');
  });

  it('does not take them along either when the other candidate was loaded before', async () => {
    const { router } = await openCandidate('Ivy');
    await act(() => router.navigate(`/candidates/${ids.alice}`));
    await screen.findByRole('heading', { name: 'Alice', level: 1 });
    await userEvent.type(mine(), ' Draft');
    act(() => void router.navigate(`/candidates/${idOf('Ivy')}`));
    await userEvent.click((await dialog('Leave without saving?')).getByRole('button', { name: 'Leave' }));
    await screen.findByRole('heading', { name: 'Ivy', level: 1 });
    expect(mine()).toHaveValue('');
  });
});
