import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { db, ids, signInAs } from '../../src/mocks/db';
import { renderApp, setupMockApi } from '../render-app';
import { stubDevice } from '../system-theme';

const WAKING = 'Waking up the server, this can take about a minute';
const server = setupMockApi();
const serverError = () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'stack trace' } }, { status: 500 });

// The sample data seen on Dec 16, 2026: 13 upcoming meetings and 12 in the history. Dan has 4 upcoming ones.
const headings = () => screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
const firstCard = (name: string) => waitFor(() => expect(headings()[0]).toBe(name));
const search = () => screen.getByRole('searchbox', { name: 'Search candidate or title' });
const mine = () => screen.getByRole('checkbox', { name: 'My interviews only' });
const next = () => screen.getByRole('button', { name: /Next/ });

async function pickStatus(name: string) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Status' }));
  await userEvent.click(await screen.findByTitle(name));
}

function openAs(user: 'recruiter' | 'dan', path = '/') {
  signInAs(ids[user]);
  return renderApp(path);
}

/** Records the queries that reach the API. */
function recordRequests() {
  const queries: string[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (url.pathname === '/api/meetings') queries.push(url.search);
  });
  return queries;
}

describe('dashboard (SPEC 4.2)', () => {
  it('shows the next meetings first', async () => {
    openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    expect(screen.getByRole('heading', { name: 'Upcoming Meetings', level: 1 })).toBeInTheDocument();
    expect(headings().slice(1, 3)).toEqual(['Alice – Software Engineer', 'Bob – Backend Engineer']);
    expect(screen.queryByText('Ended')).not.toBeInTheDocument();
    expect(headings()).toHaveLength(10);
  });

  it.each([
    ['upcoming', false],
    ['upcoming', true],
    ['history', false],
    ['history', true],
  ] as const)('names the timezone under the title, before any time (%s, mobile: %s)', async (view, mobile) => {
    stubDevice({ mobile });
    openAs('recruiter', `/?view=${view}&mine=false`);
    await firstCard('Hiro – Backend Engineer');
    const note = screen.getByText('Times shown in Asia/Bangkok (GMT+7)');
    const { DOCUMENT_POSITION_FOLLOWING: AFTER } = Node;
    expect(screen.getByRole('heading', { level: 1 }).compareDocumentPosition(note) & AFTER).toBeTruthy();
    expect(note.compareDocumentPosition(screen.getByRole('tablist')) & AFTER).toBeTruthy();
  });

  it('shows the latest meetings first in the history', async () => {
    const { currentPath } = openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    await userEvent.click(screen.getByRole('tab', { name: 'History' }));
    expect(await screen.findByRole('heading', { name: 'Meeting History', level: 1 })).toBeInTheDocument();
    await waitFor(() => expect(headings().slice(0, 3)).toEqual(['Hiro – Backend Engineer', 'Alice – Software Engineer', 'Bob – Backend Engineer']));
    expect(screen.getAllByText('Cancelled').length).toBeGreaterThan(0);
    const cards = screen.getAllByRole('listitem').filter((item) => item.querySelector('h2'));
    expect(cards).toHaveLength(10);
    for (const card of cards) {
      const isCancelled = within(card).queryByText('Cancelled') !== null;
      expect(within(card).queryAllByText('Ended')).toHaveLength(isCancelled ? 0 : 1);
    }
    expect(currentPath()).toBe('/?view=history&mine=false');
  });

  it.each([
    ['recruiter', false, 10],
    ['dan', true, 4],
  ] as const)('opens for the %s with "My interviews only": %s', async (user, checked, count) => {
    const { currentPath, router } = openAs(user);
    await waitFor(() => expect(headings()).toHaveLength(count));
    if (checked) expect(mine()).toBeChecked();
    else expect(mine()).not.toBeChecked();
    expect(currentPath()).toBe(`/?mine=${checked}`);
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('asks the API once, after it knows whose meetings to show', async () => {
    const queries = recordRequests();
    openAs('dan');
    await waitFor(() => expect(headings()).toHaveLength(4));
    expect(queries).toEqual(['?view=upcoming&mine=true&page=1']);
  });

  it('offers to schedule a meeting only to someone who may', async () => {
    openAs('recruiter');
    expect(await screen.findByRole('link', { name: 'Schedule Meeting' })).toHaveAttribute('href', '/meetings/new');
  });

  it('does not offer it to an interviewer', async () => {
    openAs('dan');
    await waitFor(() => expect(headings()).toHaveLength(4));
    expect(screen.queryByRole('link', { name: 'Schedule Meeting' })).not.toBeInTheDocument();
  });

  it('shows what the address says, as after a refresh or from a shared link', async () => {
    openAs('recruiter', '/?view=history&q=phone&status=CONFIRMED&mine=false');
    await waitFor(() => expect(headings()).toEqual(['Grace – DevOps Engineer', 'Emma – Full Stack Engineer', 'Hiro – Backend Engineer']));
    expect(screen.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-selected', 'true');
    expect(search()).toHaveValue('phone');
    expect(screen.getByText('Confirmed', { selector: '[title]' })).toBeInTheDocument();
  });
});

describe('filters of the dashboard (SPEC 4.2)', () => {
  it('searches while typing: one entry in the history of the browser, few requests', async () => {
    const { currentPath, router } = openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    const queries = recordRequests();
    await userEvent.type(search(), ' round 2');
    await waitFor(() => expect(currentPath()).toBe('/?q=round+2&mine=false'));
    expect(router.state.historyAction).toBe('REPLACE');
    await waitFor(() => expect(headings()).toHaveLength(3));
    expect(search()).toHaveValue(' round 2');
    expect(queries.length).toBeLessThan(4);
  });

  it('does not accept a longer search than the API', async () => {
    openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    expect(search()).toHaveAttribute('maxlength', '200');
  });

  it('follows the Back button, also in the search field', async () => {
    const { router, currentPath } = openAs('recruiter', '/?mine=false');
    await firstCard('Hiro – Backend Engineer');
    await act(() => router.navigate('/?q=alice&mine=false'));
    await waitFor(() => expect(search()).toHaveValue('alice'));
    await act(() => router.navigate(-1));
    await waitFor(() => expect(search()).toHaveValue(''));
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(currentPath()).toBe('/?mine=false');
  });

  it.each([
    ['the tab', () => userEvent.click(screen.getByRole('tab', { name: 'History' })), '/?view=history&mine=false'],
    ['the status', () => pickStatus('Confirmed'), '/?status=CONFIRMED&mine=false'],
    ['"My interviews only"', () => userEvent.click(mine()), '/?mine=true'],
  ])('goes to page 1 with %s, and Back returns to the page before', async (_, change, path) => {
    const { router, currentPath } = openAs('recruiter', '/?mine=false&page=2');
    await waitFor(() => expect(headings()).toHaveLength(3));
    await change();
    await waitFor(() => expect(currentPath()).toBe(path));
    await act(() => router.navigate(-1));
    expect(currentPath()).toBe('/?mine=false&page=2');
  });

  it('goes to page 1 with a search', async () => {
    const { currentPath } = openAs('recruiter', '/?mine=false&page=2');
    await waitFor(() => expect(headings()).toHaveLength(3));
    await userEvent.type(search(), 'alice');
    await waitFor(() => expect(currentPath()).toBe('/?q=alice&mine=false'));
  });

  it('can show every status again', async () => {
    const { currentPath } = openAs('recruiter', '/?status=CONFIRMED&mine=false');
    await firstCard('Hiro – Backend Engineer');
    await pickStatus('All');
    await waitFor(() => expect(currentPath()).toBe('/?mine=false'));
  });

  it('keeps what was typed when the tab changes before the search starts', async () => {
    const { currentPath } = openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    await userEvent.type(search(), 'ali');
    await userEvent.click(screen.getByRole('tab', { name: 'History' }));
    await waitFor(() => expect(currentPath()).toBe('/?view=history&q=ali&mine=false'));
    expect(search()).toHaveValue('ali');
  });
});

describe('pages of the dashboard (SPEC 4.2)', () => {
  it('goes to the next page and back, starting at the top', async () => {
    const { currentPath } = openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Prev/ })).toBeDisabled();
    document.documentElement.scrollTop = 500;
    await userEvent.click(next());
    await waitFor(() => expect(headings()).toHaveLength(3));
    expect(document.documentElement.scrollTop).toBe(0);
    expect(currentPath()).toBe('/?mine=false&page=2');
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(next()).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /Prev/ }));
    await waitFor(() => expect(headings()).toHaveLength(10));
  });

  it('shortens the page number on mobile', async () => {
    stubDevice({ mobile: true });
    openAs('recruiter');
    expect(await screen.findByText('1 of 2')).toBeInTheDocument();
  });

  it('shows the last page when the number in the address is too high', async () => {
    const { currentPath, router } = openAs('recruiter', '/?mine=false&page=9');
    await waitFor(() => expect(headings()).toHaveLength(3));
    expect(currentPath()).toBe('/?mine=false&page=2');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('does not say that there are no meetings while the last page loads after a number that is too high', async () => {
    // The page past the end is answered, the last page waits.
    let asked = 0;
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    server.use(http.get('/api/meetings', async () => { if ((asked += 1) === 2) await gate; }));
    openAs('recruiter', '/?mine=false&page=9');
    await waitFor(() => expect(asked).toBe(2));
    expect(screen.getByRole('region', { name: 'Loading' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'No upcoming meetings' })).not.toBeInTheDocument();
    answer();
    await waitFor(() => expect(headings()).toHaveLength(3));
  });

  it('has no page buttons when everything fits on one page', async () => {
    openAs('dan');
    await waitFor(() => expect(headings()).toHaveLength(4));
    expect(screen.queryByRole('button', { name: /Next|Prev/ })).not.toBeInTheDocument();
  });
});

describe('dashboard without meetings (SPEC 4.2)', () => {
  it.each([
    ['recruiter', '/', 'No upcoming meetings', 'Schedule the first one to get started.'],
    ['dan', '/', 'No upcoming meetings', 'You have no interviews scheduled yet.'],
    ['recruiter', '/?view=history', 'No past meetings', 'Meetings appear here after they end or are cancelled.'],
    ['dan', '/?view=history', 'No past meetings', 'Meetings appear here after they end or are cancelled.'],
  ] as const)('tells the %s at %s', async (user, path, title, text) => {
    db.meetings.length = 0;
    openAs(user, path);
    expect(await screen.findByRole('heading', { name: title, level: 2 })).toBeInTheDocument();
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    // One button at the top of the page, and one in the invitation
    const links = user === 'recruiter' ? (path === '/' ? 2 : 1) : 0;
    expect(screen.queryAllByRole('link', { name: 'Schedule Meeting' })).toHaveLength(links);
  });

  it.each([
    ['recruiter', '/?q=nobody&status=PENDING&mine=true', '/?mine=false'],
    ['dan', '/?view=history&q=nobody&mine=false', '/?view=history&mine=true'],
    ['recruiter', '/?status=CANCELLED&mine=false', '/?mine=false'],
  ] as const)('lets the %s clear the filters of %s', async (user, path, cleared) => {
    const { currentPath } = openAs(user, path);
    expect(await screen.findByRole('heading', { name: 'No meetings match your search', level: 2 })).toBeInTheDocument();
    expect(screen.getByText('Try another name or status.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(headings().length).toBeGreaterThan(1));
    expect(currentPath()).toBe(cleared);
    expect(search()).toHaveValue('');
  });

  it('also clears a search that has not started yet', async () => {
    const { currentPath } = openAs('recruiter', '/?status=CANCELLED&mine=false');
    const clear = await screen.findByRole('button', { name: 'Clear filters' });
    await userEvent.type(search(), 'ali');
    await userEvent.click(clear);
    await firstCard('Hiro – Backend Engineer');
    expect(search()).toHaveValue('');
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(currentPath()).toBe('/?mine=false');
  });
});

describe('loading the dashboard (SPEC 4, every page)', () => {
  it('shows that it is loading, then offers to try again when that fails', async () => {
    let fail = () => {};
    const gate = new Promise<void>((resolve) => { fail = resolve; });
    server.use(http.get('/api/meetings', async () => { await gate; return HttpResponse.error(); }, { once: true }));
    openAs('recruiter');
    expect(await screen.findByRole('heading', { name: 'Upcoming Meetings', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Loading' })).toBeInTheDocument();
    fail();
    const alert = within(await screen.findByRole('alert'));
    expect(alert.getByRole('heading', { name: "Couldn't load meetings", level: 2 })).toBeInTheDocument();
    await userEvent.click(alert.getByRole('button', { name: 'Try again' }));
    await firstCard('Hiro – Backend Engineer');
  });

  it('keeps the list in view while the next page loads', async () => {
    openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    server.use(http.get('/api/meetings', async () => { await gate; }, { once: true }));
    await userEvent.click(next());
    await waitFor(() => expect(screen.getByRole('list', { name: 'Meetings' })).toHaveAttribute('aria-busy', 'true'));
    expect(headings()).toHaveLength(10);
    answer();
    await waitFor(() => expect(headings()).toHaveLength(3));
    expect(screen.getByRole('list', { name: 'Meetings' })).toHaveAttribute('aria-busy', 'false');
  });

  /** Holds the next answer of the list until it is let go */
  function holdNextList() {
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    const held = { asked: false, answer };
    server.use(http.get('/api/meetings', async () => { held.asked = true; await gate; }, { once: true }));
    return held;
  }

  /** The icon that turns in the search field. Hidden from screen readers, which have aria-busy of the list instead. */
  const turning = () => screen.queryByLabelText('loading');

  /** Whether a screen reader is told that what the message says is about to change */
  const busyOf = (title: string) => screen.getByRole('heading', { name: title, level: 2 }).closest('[aria-busy]')?.getAttribute('aria-busy');

  const expectKeptEmpty = () => {
    expect(busyOf('No meetings match your search')).toBe('true');
    expect(screen.queryByRole('region', { name: 'Loading' })).not.toBeInTheDocument();
    expect(turning()).toBeInTheDocument();
  };

  it('keeps a search that found nothing in view while the next one loads, with the search field turning (SPEC 4.2)', async () => {
    openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    await userEvent.type(search(), 'nobody');
    expect(await screen.findByRole('heading', { name: 'No meetings match your search', level: 2 })).toBeInTheDocument();
    expect(turning()).not.toBeInTheDocument();
    const held = holdNextList();
    await userEvent.type(search(), ' else');
    await waitFor(() => expect(held.asked).toBe(true));
    expectKeptEmpty();
    held.answer();
    await waitFor(() => expect(turning()).not.toBeInTheDocument());
    expect(busyOf('No meetings match your search')).toBe('false');
  });

  it('keeps saying that there are no meetings, not that a search found none, while the list of everyone loads', async () => {
    // An interviewer without meetings of their own
    for (const meeting of db.meetings) meeting.interviewerIds = meeting.interviewerIds.filter((id) => id !== ids.ploy);
    signInAs(ids.ploy);
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'No upcoming meetings', level: 2 })).toBeInTheDocument();
    const held = holdNextList();
    await userEvent.click(screen.getByRole('checkbox', { name: 'My interviews only' }));
    await waitFor(() => expect(held.asked).toBe(true));
    expect(busyOf('No upcoming meetings')).toBe('true');
    expect(screen.queryByRole('heading', { name: 'No meetings match your search' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Loading' })).not.toBeInTheDocument();
    expect(turning()).toBeInTheDocument();
    held.answer();
    await firstCard('Hiro – Backend Engineer');
  });

  it('keeps saying that the search found nothing while the list without it loads', async () => {
    openAs('recruiter', '/?q=nobody');
    expect(await screen.findByRole('heading', { name: 'No meetings match your search', level: 2 })).toBeInTheDocument();
    const held = holdNextList();
    await userEvent.clear(search());
    await waitFor(() => expect(held.asked).toBe(true));
    expectKeptEmpty();
    expect(screen.queryByRole('heading', { name: 'No upcoming meetings' })).not.toBeInTheDocument();
    held.answer();
    await firstCard('Hiro – Backend Engineer');
    expect(turning()).not.toBeInTheDocument();
  });

  it('explains a long wait for the next page, with the list still in view (SPEC 10)', async () => {
    openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    server.use(http.get('/api/meetings', () => new HttpResponse(null, { status: 503 })));
    await userEvent.click(next());
    expect(await screen.findByText(WAKING)).toBeInTheDocument();
    expect(headings()).toHaveLength(10);
  });

  it('explains a wait of more than 5 seconds for the next page (SPEC 10)', async () => {
    openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    server.use(http.get('/api/meetings', () => new Promise<never>(() => {})));
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
    fireEvent.click(next());
    await act(() => vi.advanceTimersByTimeAsync(4_500));
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(screen.getByText(WAKING)).toBeInTheDocument();
    expect(headings()).toHaveLength(10);
  });

  it('explains the wait when a sleeping server has to load an open list again (SPEC 10)', async () => {
    const { queryClient } = openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    server.use(http.get('/api/meetings', () => new HttpResponse(null, { status: 503 })));
    act(() => void queryClient.invalidateQueries({ queryKey: ['meetings'] }));
    expect(await screen.findByText(WAKING)).toBeInTheDocument();
    expect(headings()).toHaveLength(10);
  });

  it('says that an open list could not be loaded again, and keeps it', async () => {
    const { queryClient } = openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    server.use(http.get('/api/meetings', serverError, { once: true }));
    act(() => void queryClient.invalidateQueries({ queryKey: ['meetings'] }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("Couldn't load meetings");
    expect(alert).toHaveTextContent('Something went wrong. Please try again.');
    expect(headings()).toHaveLength(10);
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(headings()).toHaveLength(10);
  });

  it('says that the server cannot be reached once it has stopped asking (SPEC 10)', async () => {
    const { queryClient } = openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    server.use(http.get('/api/meetings', () => new HttpResponse(null, { status: 503 })));
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
    act(() => void queryClient.invalidateQueries({ queryKey: ['meetings'] }));
    for (let second = 0; second < 120 && !screen.queryByRole('alert'); second += 1) await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load meetings");
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    expect(headings()).toHaveLength(10);
  });

  it('explains an error of the API in words of its own', async () => {
    server.use(http.get('/api/meetings', serverError));
    openAs('recruiter');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong. Please try again.');
    expect(alert).not.toHaveTextContent('stack trace');
  });

  it('tells a screen reader about a search without results', async () => {
    openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    // Changes are only announced inside a region that was already there.
    const regions = screen.getAllByRole('status');
    await userEvent.type(search(), 'nobody');
    const title = await screen.findByRole('heading', { name: 'No meetings match your search' });
    expect(regions).toContain(title.closest('[role="status"]'));
  });

  it('never shows the meetings of one tab under the name of the other', async () => {
    openAs('recruiter');
    await firstCard('Hiro – Backend Engineer');
    server.use(http.get('/api/meetings', () => new Promise<never>(() => {})));
    await userEvent.click(screen.getByRole('tab', { name: 'History' }));
    expect(await screen.findByRole('region', { name: 'Loading' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });
});
