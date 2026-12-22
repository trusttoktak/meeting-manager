import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { db, ids, signInAs } from '../../src/mocks/db';
import { permissions } from '../../src/mocks/http';
import { card, cardIn, dialog, idOf, meetingOf, NEXT, openCandidate, PAST, RUNNING, section, showTab, tab, titles } from '../candidate-steps';
import { fillMeeting, submitButton } from '../meeting-form-steps';
import { renderApp, setupMockApi } from '../render-app';
import { stubDevice } from '../system-theme';

const server = setupMockApi();
const WAKING = 'Waking up the server, this can take about a minute';
/** When NEXT starts, which tells its buttons apart from those of other meetings */
const NEXT_AT = 'Dec 18, 2026 · 10:00 AM';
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
    await showTab('History');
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
    await showTab('History');
    expect(card(PAST).queryByText(/Notes:/)).not.toBeInTheDocument();
  });

  it('says when nobody is the interviewer yet', async () => {
    await openCandidate('Chai');
    const [first] = section('Meeting Info').getAllByRole('listitem');
    expect(first).toHaveTextContent('No interviewer yet');
  });

  it('shows the feedback of a meeting', async () => {
    await openCandidate();
    await showTab('History');
    const past = card(PAST);
    expect(past.getByText('4 / 5')).toBeInTheDocument();
    expect(past.getByText('Clear answers and tidy code.')).toBeInTheDocument();
    expect(past.getByText('Dan · Dec 14, 2026')).toBeInTheDocument();
  });

  it('says so when there are no meetings', async () => {
    db.meetings = db.meetings.filter((meeting) => meeting.candidateId !== ids.alice);
    await openCandidate();
    expect(section('History').getByText('No past meetings')).toBeInTheDocument();
    await showTab('Meeting Info');
    expect(section('Meeting Info').getByText('No upcoming meetings')).toBeInTheDocument();
  });

  it('is what "View Details" opens', async () => {
    signInAs(ids.recruiter);
    const { currentPath } = renderApp('/?mine=false&q=alice');
    await userEvent.click((await screen.findAllByRole('link', { name: `View Details: ${NEXT}, ${NEXT_AT}` }))[0] as HTMLElement);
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

describe('the tabs of meetings (SPEC 4.4)', () => {
  const isShown = (name: 'Meeting Info' | 'History') => expect(tab(name)).toHaveAttribute('aria-selected', 'true');

  it('names the number of meetings in each, and opens Meeting Info when one is to come', async () => {
    const { currentPath } = await openCandidate();
    expect(tab('Meeting Info')).toHaveTextContent('Meeting Info (2)');
    expect(tab('History')).toHaveTextContent('History (1)');
    isShown('Meeting Info');
    expect(currentPath()).toBe(`/candidates/${ids.alice}`);
  });

  it('opens History when nothing is to come, without changing the address', async () => {
    const { currentPath } = await openCandidate('Ivy');
    isShown('History');
    expect(tab('Meeting Info')).toHaveTextContent('Meeting Info (0)');
    expect(titles(section('History'))).toEqual(['Final round – Meet the manager', 'Round 1 – Coding']);
    expect(currentPath()).toBe(`/candidates/${idOf('Ivy')}`);
  });

  it('changes the tab without changing the address or the history of the browser', async () => {
    const { router, currentPath } = await openCandidate();
    const entry = router.state.location.key;
    await showTab('History');
    isShown('History');
    expect(titles(section('History'))).toEqual([PAST]);
    expect(currentPath()).toBe(`/candidates/${ids.alice}`);
    // Pushing or replacing would both make a new entry.
    expect(router.state.location.key).toBe(entry);
  });

  it('chooses the tab by the same rule again when the page is opened by Back', async () => {
    const { router } = await openCandidate('Ivy');
    await showTab('Meeting Info');
    await act(() => router.navigate('/'));
    await screen.findByRole('heading', { name: 'Upcoming Meetings' });
    await act(() => router.navigate(-1));
    await screen.findByRole('heading', { name: 'Ivy', level: 1 });
    isShown('History');
  });

  it('does not change the tab by itself when the last meeting to come is cancelled', async () => {
    await openCandidate('Hiro');
    await userEvent.click(card(RUNNING).getByRole('button', { name: /^Cancel Meeting/ }));
    await userEvent.click((await dialog('Cancel this meeting?')).getByRole('button', { name: 'Cancel Meeting' }));
    expect(await section('Meeting Info').findByText('No upcoming meetings')).toBeInTheDocument();
    isShown('Meeting Info');
    expect(tab('History')).toHaveTextContent('History (3)');
  });

  it('does not change the tab by itself when a meeting is booked meanwhile', async () => {
    const { queryClient } = await openCandidate('Ivy');
    const [past] = db.meetings.filter((meeting) => meeting.candidateId === idOf('Ivy'));
    if (!past) throw new Error('No meeting');
    db.meetings.push({ ...past, id: 'x', startAt: '2026-12-20T03:00:00.000Z', endAt: '2026-12-20T04:00:00.000Z' });
    await act(() => queryClient.invalidateQueries());
    await waitFor(() => expect(tab('Meeting Info')).toHaveTextContent('Meeting Info (1)'));
    isShown('History');
  });

  it('chooses by what the page has now, and not by what it had on the visit before', async () => {
    const { router } = await openCandidate('Hiro');
    await act(() => router.navigate('/'));
    await screen.findByRole('heading', { name: 'Upcoming Meetings' });
    meetingOf('Hiro', RUNNING).status = 'CANCELLED';
    await act(() => router.navigate(-1));
    await screen.findByRole('heading', { name: 'Hiro', level: 1 });
    await waitFor(() => expect(tab('History')).toHaveTextContent('History (3)'));
    isShown('History');
  });

  it('opens Meeting Info with the next round, after it is booked (SPEC 3)', async () => {
    db.meetings = db.meetings.filter((meeting) => meeting.candidateId !== ids.alice || Date.parse(meeting.endAt) < Date.now());
    await openCandidate();
    isShown('History');
    await userEvent.click(screen.getByRole('link', { name: 'Schedule Next Round' }));
    await screen.findByRole('heading', { name: 'Schedule a New Meeting', level: 1 });
    await fillMeeting();
    await userEvent.click(submitButton());
    expect(await screen.findByText('Meeting booked')).toBeInTheDocument();
    await screen.findByRole('heading', { name: 'Alice', level: 1 });
    await waitFor(() => expect(tab('Meeting Info')).toHaveTextContent('Meeting Info (1)'));
    isShown('Meeting Info');
  });

  it('chooses again when Back goes to another visit of the same page', async () => {
    const { router } = await openCandidate();
    await showTab('History');
    await act(() => router.navigate(`/candidates/${ids.alice}`));
    await waitFor(() => isShown('Meeting Info'));
    await showTab('History');
    await act(() => router.navigate(-1));
    await waitFor(() => isShown('Meeting Info'));
  });

  it('keeps the headings in order with either tab, so that a screen reader skips no level', async () => {
    const inOrder = () => {
      const levels = screen.getAllByRole('heading').map((heading) => Number(heading.getAttribute('aria-level') ?? heading.tagName.slice(1)));
      expect(levels[0]).toBe(1);
      levels.forEach((level, index) => expect(level).toBeLessThanOrEqual((levels[index - 1] ?? 0) + 1));
    };
    await openCandidate();
    inOrder();
    await showTab('History');
    inOrder();
  });

  it('shows the notes with either tab', async () => {
    await openCandidate();
    expect(section('Interview Notes').getByRole('textbox', { name: 'My notes' })).toBeInTheDocument();
    await showTab('History');
    expect(section('Interview Notes').getByRole('textbox', { name: 'My notes' })).toBeInTheDocument();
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

  it('is not mentioned any more once it has stopped asking', async () => {
    const { queryClient } = await openCandidate();
    server.use(http.get('/api/candidates/:id', () => new HttpResponse(null, { status: 503 })));
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
    act(() => void queryClient.invalidateQueries({ queryKey: ['candidates', 'detail'] }));
    for (let second = 0; second < 120 && !screen.queryByRole('alert'); second += 1) await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load the candidate");
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Alice', level: 1 })).toBeInTheDocument();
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
    if ([PAST, 'Called off'].includes(title)) await showTab('History');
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
    if ([PAST, 'Called off'].includes(title)) await showTab('History');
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

  it('links to the edit form', async () => {
    await openCandidate();
    const { id } = meetingOf('Alice', NEXT);
    expect(card(NEXT).getByRole('link', { name: `Edit Meeting: ${NEXT}, ${NEXT_AT}` })).toHaveAttribute('href', `/meetings/${id}/edit`);
  });

  it('names the buttons of two meetings with the same title apart by their time, after the text shown (SPEC 4, every page; WCAG 2.5.3)', async () => {
    // A second meeting without a title of its own gets the same one (SPEC 2).
    db.meetings.push({ ...meetingOf('Alice', NEXT), id: 'second', startAt: '2026-12-22T07:00:00.000Z', endAt: '2026-12-22T08:00:00.000Z', feedback: [], activity: [] });
    await openCandidate();
    const info = section('Meeting Info');
    expect(info.getAllByRole('heading', { name: NEXT, level: 2 })).toHaveLength(2);
    for (const at of [NEXT_AT, 'Dec 22, 2026 · 2:00 PM']) {
      expect(info.getByRole('link', { name: `Edit Meeting: ${NEXT}, ${at}` })).toHaveTextContent('Edit Meeting');
      for (const text of ['Cancel Meeting', 'Add to Calendar', 'Activity', 'Delete']) {
        expect(info.getByRole('button', { name: `${text}: ${NEXT}, ${at}` })).toHaveTextContent(text);
      }
    }
    await showTab('History');
    expect(card(PAST).getByRole('list', { name: `Feedback: ${PAST}, Dec 14, 2026 · 2:00 PM` })).toBeInTheDocument();
  });

  it('names apart the buttons that load the activity of each meeting again (SPEC 4, every page; WCAG 2.5.3)', async () => {
    db.meetings.push({ ...meetingOf('Alice', NEXT), id: 'second', startAt: '2026-12-22T07:00:00.000Z', endAt: '2026-12-22T08:00:00.000Z', feedback: [], activity: [] });
    await openCandidate();
    server.use(http.get('/api/meetings/:id/activity', serverError));
    const info = section('Meeting Info');
    const times = [NEXT_AT, 'Dec 22, 2026 · 2:00 PM'];
    for (const at of times) await userEvent.click(info.getByRole('button', { name: `Activity: ${NEXT}, ${at}` }));
    await waitFor(() => expect(info.getAllByText("Couldn't load the activity")).toHaveLength(2));
    for (const at of times) {
      expect(info.getByRole('button', { name: `Try again: ${NEXT}, ${at}` })).toHaveTextContent('Try again');
    }
  });

  it('names apart a cancelled meeting and one booked again at its time with the same title (SPEC 4, every page)', async () => {
    db.meetings.push({ ...meetingOf('Alice', PAST), id: 'cancelled', status: 'CANCELLED', feedback: [], activity: [] });
    await openCandidate();
    await showTab('History');
    const history = section('History');
    expect(history.getAllByRole('heading', { name: PAST, level: 2 })).toHaveLength(2);
    for (const name of [`${PAST}, Dec 14, 2026 · 2:00 PM`, `${PAST}, Dec 14, 2026 · 2:00 PM, Cancelled`]) {
      expect(history.getByRole('button', { name: `Delete: ${name}` })).toHaveTextContent('Delete');
      expect(history.getByRole('button', { name: `Activity: ${name}` })).toHaveTextContent('Activity');
    }
  });
});

/** The files that the page gives to the browser to save */
function recordSavedFiles() {
  const files: { name: string; blob: Blob }[] = [];
  const blobs = new Map<string, Blob>();
  let made = 0;
  vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    made += 1;
    const url = `blob:http://localhost/file-${made}`;
    if (blob instanceof Blob) blobs.set(url, blob);
    return url;
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => void blobs.delete(url));
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    const blob = blobs.get(this.href);
    if (blob) files.push({ name: this.download, blob });
  });
  return files;
}

/** How often the calendar file was asked for */
function countFileRequests() {
  const asked = { count: 0 };
  server.events.on('request:start', ({ request }) => {
    if (new URL(request.url).pathname.endsWith('/ics')) asked.count += 1;
  });
  return asked;
}

describe('Add to Calendar (SPEC 4.4)', () => {
  const addToCalendar = () => card(NEXT).getByRole('button', { name: `Add to Calendar: ${NEXT}, ${NEXT_AT}` });

  it('saves the calendar file of the meeting', async () => {
    const files = recordSavedFiles();
    await openCandidate();
    await userEvent.click(addToCalendar());
    await waitFor(() => expect(files).toHaveLength(1));
    const [file] = files;
    expect(file?.name).toBe('meeting.ics');
    expect(await file?.blob.text()).toContain(`UID:${meetingOf('Alice', NEXT).id}`);
  });

  it('cannot be pressed again while the file is coming', async () => {
    const files = recordSavedFiles();
    const asked = countFileRequests();
    let send = () => {};
    const sent = new Promise<void>((resolve) => (send = resolve));
    server.use(
      http.get('/api/meetings/:id/ics', async () => {
        await sent;
        return new HttpResponse('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n', {
          headers: { 'Content-Type': 'text/calendar', 'Content-Disposition': 'attachment; filename="meeting.ics"' },
        });
      }),
    );
    await openCandidate();
    await userEvent.dblClick(addToCalendar());
    await userEvent.click(addToCalendar());
    send();
    await waitFor(() => expect(files).toHaveLength(1));
    expect(asked.count).toBe(1);
    // And again once it is there
    await userEvent.click(addToCalendar());
    await waitFor(() => expect(files).toHaveLength(2));
  });

  it.each([
    ['has been cancelled', 'This meeting has been cancelled.', () => void (meetingOf('Alice', NEXT).status = 'CANCELLED')],
    ['no longer exists', 'This item no longer exists.', () => void db.meetings.splice(db.meetings.indexOf(meetingOf('Alice', NEXT)), 1)],
  ])('says so when the meeting %s, and shows the page as it is now', async (_, text, change) => {
    const files = recordSavedFiles();
    await openCandidate();
    const button = addToCalendar();
    change();
    await userEvent.click(button);
    expect(await screen.findByText(text)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: `Add to Calendar: ${NEXT}, ${NEXT_AT}` })).not.toBeInTheDocument());
    expect(files).toEqual([]);
  });

  it.each([
    ['the server cannot be reached', "We couldn't reach the server. Please try again.", () => HttpResponse.error()],
    ['the server fails', 'Something went wrong. Please try again.', serverError],
  ])('says so when %s, and can be pressed again', async (_, text, answer) => {
    const files = recordSavedFiles();
    server.use(http.get('/api/meetings/:id/ics', answer, { once: true }));
    await openCandidate();
    await userEvent.click(addToCalendar());
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(files).toEqual([]);
    await userEvent.click(addToCalendar());
    await waitFor(() => expect(files).toHaveLength(1));
  });

  it('tells that the server is waking up, and tries again by itself (SPEC 10)', async () => {
    const files = recordSavedFiles();
    const asked = countFileRequests();
    server.use(http.get('/api/meetings/:id/ics', () => new HttpResponse(null, { status: 503 }), { once: true }));
    await openCandidate();
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
    fireEvent.click(addToCalendar());
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(card(NEXT).getByRole('status')).toHaveTextContent(WAKING);
    await act(() => vi.advanceTimersByTimeAsync(5_000));
    expect(asked.count).toBe(2);
    expect(files).toHaveLength(1);
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
  });

  it('explains a wait of more than 5 seconds (SPEC 10)', async () => {
    server.use(http.get('/api/meetings/:id/ics', () => new Promise<never>(() => {})));
    await openCandidate();
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
    fireEvent.click(addToCalendar());
    await act(() => vi.advanceTimersByTimeAsync(4_500));
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(card(NEXT).getByRole('status')).toHaveTextContent(WAKING);
  });

  it('says that the server cannot be reached once it has stopped trying (SPEC 4.4, SPEC 10)', async () => {
    const files = recordSavedFiles();
    const asked = countFileRequests();
    server.use(http.get('/api/meetings/:id/ics', () => new HttpResponse(null, { status: 503 })));
    await openCandidate();
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
    fireEvent.click(addToCalendar());
    for (let wait = 0; wait < 120 && !screen.queryByText("We couldn't reach the server. Please try again."); wait += 1) {
      await act(() => vi.advanceTimersByTimeAsync(1_000));
    }
    expect(screen.getByText("We couldn't reach the server. Please try again.")).toBeInTheDocument();
    expect(asked.count).toBeGreaterThan(2);
    // Nor afterwards under the button
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    expect(files).toEqual([]);
  });

  it('still shows that the file is coming after the page is opened again', async () => {
    const asked = countFileRequests();
    server.use(http.get('/api/meetings/:id/ics', () => new Promise<never>(() => {})));
    const { router } = await openCandidate();
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
    fireEvent.click(addToCalendar());
    await act(() => router.navigate('/'));
    await act(() => router.navigate(-1));
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(within(addToCalendar()).getByRole('img', { name: 'loading' })).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(5_500));
    expect(card(NEXT).getByRole('status')).toHaveTextContent(WAKING);
    fireEvent.click(addToCalendar());
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(asked.count).toBe(1);
  });

  it.each([
    ['has been cancelled', () => void (meetingOf('Alice', NEXT).status = 'CANCELLED')],
    ['no longer exists', () => void db.meetings.splice(db.meetings.indexOf(meetingOf('Alice', NEXT)), 1)],
  ])('keeps the keyboard on the meetings when the meeting %s', async (_, change) => {
    recordSavedFiles();
    await openCandidate();
    change();
    await userEvent.click(addToCalendar());
    await waitFor(() => expect(screen.queryByRole('button', { name: `Add to Calendar: ${NEXT}, ${NEXT_AT}` })).not.toBeInTheDocument());
    await waitFor(() => expect(tab('Meeting Info')).toHaveFocus());
  });

  it('sends the user to login when the session has expired', async () => {
    const files = recordSavedFiles();
    const { currentPath } = await openCandidate();
    signInAs(null);
    await userEvent.click(addToCalendar());
    expect(await screen.findByText('Your session has expired')).toBeInTheDocument();
    expect(currentPath()).toBe('/login');
    expect(files).toEqual([]);
    // Said once, on the Login page, and not again in a message of its own
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(screen.getAllByText('Your session has expired')).toHaveLength(1);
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
    await userEvent.click(card(NEXT).getByRole('button', { name: `Try again: ${NEXT}, ${NEXT_AT}` }));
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

  it('shows a user without candidate:update-notes their notes read only and no Save Notes, as a role could be made so (SPEC 5)', async () => {
    server.use(
      http.get('/api/auth/me', () => {
        const user = db.users.find(({ id }) => id === db.sessionUserId);
        if (!user) return HttpResponse.json({ user: null, permissions: [] });
        const { id, name, email, role } = user;
        return HttpResponse.json({ user: { id, name, email, role }, permissions: permissions[role].filter((permission) => permission !== 'candidate:update-notes') });
      }),
    );
    await openCandidate();
    expect(mine()).toHaveValue('Available to start in February.');
    expect(mine()).toHaveAttribute('readonly');
    expect(notes().queryByRole('button', { name: 'Save Notes' })).not.toBeInTheDocument();
    expect(notes().getByText('Strong in algorithms. Ask about scaling next time.')).toBeInTheDocument();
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
    await showTab('History');
    await userEvent.click(card(PAST).getByRole('button', { name: /^Delete/ }));
    await userEvent.click((await dialog('Delete this meeting?')).getByRole('button', { name: 'Delete' }));
    expect(await section('History').findByText('No past meetings')).toBeInTheDocument();
    answer();
    expect(await screen.findByText('Notes saved')).toBeInTheDocument();
    await waitFor(() => expect(section('History').getByText('No past meetings')).toBeInTheDocument());
  });

  it('says when the notes of the user were saved last', async () => {
    await openCandidate();
    expect(notes().getByText('Last saved Dec 15, 2026 · 10:00 AM')).toBeInTheDocument();
    await userEvent.type(mine(), ' Or March.');
    await userEvent.click(save());
    expect(await notes().findByText('Last saved Dec 16, 2026 · 10:00 AM')).toBeInTheDocument();
  });

  it('says nothing about saving before the user has notes', async () => {
    await openCandidate('Alice', 'mia');
    expect(notes().queryByText(/Last saved/)).not.toBeInTheDocument();
  });

  it('deletes the notes when the text is emptied', async () => {
    await openCandidate();
    await userEvent.clear(mine());
    await userEvent.click(save());
    expect(await screen.findByText('Notes deleted')).toBeInTheDocument();
    await waitFor(() => expect(notes().queryByText(/Last saved/)).not.toBeInTheDocument());
    expect(db.notes.some((note) => note.authorId === ids.recruiter)).toBe(false);
  });

  it('asks to try again when a sleeping server refuses it, as it is not sent again by itself (SPEC 10)', async () => {
    await openCandidate();
    server.use(http.put('/api/candidates/:id/notes', () => new HttpResponse(null, { status: 503 })));
    await userEvent.type(mine(), ' Likes tests.');
    await userEvent.click(save());
    expect(await notes().findByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    expect(mine()).toHaveValue('Available to start in February. Likes tests.');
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
    await showTab('History');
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
