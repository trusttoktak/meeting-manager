import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { db, ids, signInAs } from '../../src/mocks/db';
import { renderApp, setupMockApi } from '../render-app';
import { stubDevice } from '../system-theme';

const server = setupMockApi();
const WAKING = 'Waking up the server, this can take about a minute';
const serverError = () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'stack trace' } }, { status: 500 });

// Seen on Wed, Dec 16, 2026 in Bangkok. Dan interviews on Dec 8, 9, 14, 15 (ended), 18, 24, 25 and 28,
// and was also on a meeting of Dec 4 that was cancelled.
const DAN_DAYS = ['Dec 8, 2026', 'Dec 9, 2026', 'Dec 14, 2026', 'Dec 15, 2026', 'Dec 18, 2026', 'Dec 24, 2026', 'Dec 25, 2026', 'Dec 28, 2026'];

async function openPage(user: 'dan' | 'recruiter' = 'dan', path = '/calendar') {
  signInAs(ids[user]);
  const app = renderApp(path);
  await screen.findByRole('heading', { name: 'My Calendar', level: 1 });
  return app;
}

/** Waits for the grid as well */
async function openCalendar(user: 'dan' | 'recruiter' = 'dan', path = '/calendar') {
  const app = await openPage(user, path);
  await screen.findByRole('button', { name: 'Next month' });
  return app;
}

/** The meetings that the calendar asked for */
function recordPeriods() {
  const periods: { from: string | null; to: string | null }[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (url.pathname === '/api/calendar') periods.push({ from: url.searchParams.get('from'), to: url.searchParams.get('to') });
  });
  return periods;
}

const day = (name: string) => screen.getByRole('button', { name });
const findDay = (name: string) => screen.findByRole('button', { name });
/** The days whose names tell a number of meetings */
const busyDays = () =>
  screen
    .queryAllByRole('button', { name: /, \d+ meetings?$/ })
    .map((button) => button.getAttribute('aria-label') ?? '');
const monthTitle = () => screen.getByRole('heading', { level: 2, name: /^\w+ \d{4}$/ });
/** The list of the day that is chosen, by its heading such as "Fri, Dec 18, 2026" */
const dayList = (heading: string) => within(screen.getByRole('region', { name: heading }));
const itemsOf = (heading: string) => dayList(heading).queryAllByRole('link');
const selected = () => screen.getAllByRole('button', { pressed: true }).map((button) => button.getAttribute('aria-label'));

describe('My Calendar (SPEC 4.9)', () => {
  describe('in the menu', () => {
    it.each(['dan', 'recruiter'] as const)('is an icon with a name and a tooltip beside the theme button, for %s', async (user) => {
      signInAs(ids[user]);
      const { currentPath } = renderApp();
      const banner = within(await screen.findByRole('banner'));
      const link = await banner.findByRole('link', { name: 'My Calendar' });
      await userEvent.hover(link);
      expect(await screen.findByRole('tooltip')).toHaveTextContent('My Calendar');
      await userEvent.click(link);
      await screen.findByRole('heading', { name: 'My Calendar', level: 1 });
      expect(currentPath()).toBe('/calendar?date=2026-12-16');
      expect(banner.getByRole('link', { name: 'My Calendar' })).toHaveAttribute('aria-current', 'page');
    });

    it('shows its tooltip to the keyboard too', async () => {
      signInAs(ids.dan);
      renderApp();
      const link = await within(await screen.findByRole('banner')).findByRole('link', { name: 'My Calendar' });
      act(() => link.focus());
      expect(await screen.findByRole('tooltip')).toHaveTextContent('My Calendar');
    });

    it('is an item of the menu on a phone', async () => {
      stubDevice({ mobile: true });
      signInAs(ids.dan);
      const { currentPath } = renderApp();
      await userEvent.click(await screen.findByRole('button', { name: 'Open menu' }));
      const menu = within(await screen.findByRole('dialog', { name: 'Menu' }));
      await userEvent.click(menu.getByRole('link', { name: 'My Calendar' }));
      await screen.findByRole('heading', { name: 'My Calendar', level: 1 });
      expect(currentPath()).toBe('/calendar?date=2026-12-16');
    });
  });

  it('says what it shows, and in which timezone', async () => {
    await openCalendar();
    expect(screen.getByText('Meetings where you are an interviewer. Cancelled meetings are not shown.')).toBeInTheDocument();
    expect(screen.getByText('Times shown in Asia/Bangkok (GMT+7)')).toBeInTheDocument();
  });

  it('opens on today, in the address too, without a step back to the address without a date', async () => {
    const { currentPath, router } = await openCalendar();
    expect(monthTitle()).toHaveTextContent('December 2026');
    expect(currentPath()).toBe('/calendar?date=2026-12-16');
    expect(router.state.historyAction).toBe('REPLACE');
    expect(selected()).toEqual(['Dec 16, 2026']);
    expect(day('Dec 16, 2026')).toHaveAttribute('aria-current', 'date');
    expect(dayList('Wed, Dec 16, 2026').getByText('No meetings on this day')).toBeInTheDocument();
  });

  it('asks for every day of the grid, from midnight in the timezone of the browser', async () => {
    const periods = recordPeriods();
    await openCalendar();
    await findDay('Dec 18, 2026, 1 meeting');
    // Sun, Nov 29 to Sat, Jan 9: six weeks
    expect(periods).toEqual([{ from: '2026-11-28T17:00:00.000Z', to: '2027-01-09T17:00:00.000Z' }]);
  });

  it('counts the meetings of each day under the date, by the day that they start', async () => {
    const dan = db.meetings.find((meeting) => meeting.interviewerIds.includes(ids.dan) && meeting.startAt.startsWith('2026-12-18'));
    if (!dan) throw new Error('No meeting of Dan on Dec 18');
    // 11:30 PM to 12:30 AM in Bangkok
    db.meetings.push({ ...dan, id: 'late-id', title: 'Late call', startAt: '2026-12-18T16:30:00.000Z', endAt: '2026-12-18T17:30:00.000Z' });
    await openCalendar();
    await findDay('Dec 18, 2026, 2 meetings');
    expect(busyDays()).toEqual([...DAN_DAYS.map((date) => `${date}, ${date === 'Dec 18, 2026' ? '2 meetings' : '1 meeting'}`)]);
    expect(day('Dec 18, 2026, 2 meetings')).toHaveTextContent(/^182$/);
    expect(day('Dec 19, 2026')).toHaveTextContent(/^19$/);
  });

  it('names the next day in the time of a meeting that ends after midnight', async () => {
    const dan = db.meetings.find((meeting) => meeting.interviewerIds.includes(ids.dan) && meeting.startAt.startsWith('2026-12-18'));
    if (!dan) throw new Error('No meeting of Dan on Dec 18');
    db.meetings.push({ ...dan, id: 'late-id', title: 'Late call', startAt: '2026-12-18T16:30:00.000Z', endAt: '2026-12-18T17:30:00.000Z' });
    await openCalendar();
    await userEvent.click(await findDay('Dec 18, 2026, 2 meetings'));
    const late = itemsOf('Fri, Dec 18, 2026').find((item) => item.textContent?.includes('Late call'));
    expect(late).toHaveTextContent('11:30 PM – Dec 19, 2026 · 12:30 AM');
  });

  it('shows the meetings of the recruiter as an interviewer', async () => {
    await openCalendar('recruiter');
    await findDay('Dec 31, 2026, 1 meeting');
    expect(busyDays()).toEqual(['Dec 3, 2026, 1 meeting', 'Dec 10, 2026, 1 meeting', 'Dec 31, 2026, 1 meeting']);
  });

  it('lists the meetings of a chosen day by start time, with when, who and the round', async () => {
    const bob = db.meetings.find((meeting) => meeting.title === 'Round 2 – System design');
    if (!bob) throw new Error('No round 2 of Bob');
    // On Dec 18 at 3 PM, so before the meeting of Alice at 10 AM in the list only by time
    Object.assign(bob, { startAt: '2026-12-18T08:00:00.000Z', endAt: '2026-12-18T09:00:00.000Z' });
    const { currentPath, router } = await openCalendar();
    await userEvent.click(await findDay('Dec 18, 2026, 2 meetings'));
    expect(currentPath()).toBe('/calendar?date=2026-12-18');
    // The same month: the address changes without a step to go back to
    expect(router.state.historyAction).toBe('REPLACE');
    expect(selected()).toEqual(['Dec 18, 2026, 2 meetings']);
    const list = dayList('Fri, Dec 18, 2026');
    expect(list.getByText('2 meetings')).toBeInTheDocument();
    const [first, second] = itemsOf('Fri, Dec 18, 2026');
    expect(first).toHaveTextContent('10:00 AM – 11:00 AM');
    expect(first).toHaveTextContent('Alice – Software Engineer');
    expect(first).toHaveAttribute('href', `/candidates/${ids.alice}`);
    expect(second).toHaveTextContent('3:00 PM – 4:00 PM');
    expect(second).toHaveTextContent('Bob – Backend Engineer');
    // The round is told when it is not just the name of the candidate.
    expect(second).toHaveTextContent('Round 2 – System design');
    expect(first?.textContent?.split('Alice – Software Engineer')).toHaveLength(2);
  });

  it('says "1 meeting" for one, and marks a meeting that has ended', async () => {
    await openCalendar();
    await userEvent.click(await findDay('Dec 15, 2026, 1 meeting'));
    expect(dayList('Tue, Dec 15, 2026').getByText('1 meeting')).toBeInTheDocument();
    const [ended] = itemsOf('Tue, Dec 15, 2026');
    expect(within(ended as HTMLElement).getByText('Ended')).toBeInTheDocument();
    await userEvent.click(day('Dec 18, 2026, 1 meeting'));
    const [coming] = itemsOf('Fri, Dec 18, 2026');
    expect(within(coming as HTMLElement).queryByText('Ended')).not.toBeInTheDocument();
  });

  it('opens Candidate Summary from a meeting', async () => {
    const { currentPath } = await openCalendar();
    await userEvent.click(await findDay('Dec 18, 2026, 1 meeting'));
    const [meeting] = itemsOf('Fri, Dec 18, 2026');
    await userEvent.click(meeting as HTMLElement);
    await screen.findByRole('heading', { name: 'Alice', level: 1 });
    expect(currentPath()).toBe(`/candidates/${ids.alice}`);
  });

  it('says so for a day without meetings, without a count', async () => {
    await openCalendar();
    await userEvent.click(await findDay('Dec 20, 2026'));
    const list = dayList('Sun, Dec 20, 2026');
    expect(list.getByText('No meetings on this day')).toBeInTheDocument();
    expect(list.queryByText(/\d+ meetings?$/)).not.toBeInTheDocument();
  });

  describe('months', () => {
    it('go forward to the 1st, and back to today, each a step of the browser history', async () => {
      const periods = recordPeriods();
      const { currentPath, router } = await openCalendar();
      await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
      expect(monthTitle()).toHaveTextContent('January 2027');
      expect(currentPath()).toBe('/calendar?date=2027-01-01');
      expect(router.state.historyAction).toBe('PUSH');
      expect(selected()).toEqual(['Jan 1, 2027']);
      await waitFor(() => expect(periods).toContainEqual({ from: '2026-12-26T17:00:00.000Z', to: '2027-02-06T17:00:00.000Z' }));
      await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
      expect(currentPath()).toBe('/calendar?date=2026-12-16');
      expect(router.state.historyAction).toBe('PUSH');
      await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
      expect(monthTitle()).toHaveTextContent('November 2026');
      expect(currentPath()).toBe('/calendar?date=2026-11-01');
      // Back in the browser
      await act(() => router.navigate(-1));
      expect(currentPath()).toBe('/calendar?date=2026-12-16');
      expect(monthTitle()).toHaveTextContent('December 2026');
      expect(selected()).toEqual(['Dec 16, 2026']);
    });

    it('come back to today with Today', async () => {
      const { currentPath, router } = await openCalendar('dan', '/calendar?date=2027-03-10');
      expect(monthTitle()).toHaveTextContent('March 2027');
      await userEvent.click(screen.getByRole('button', { name: 'Today' }));
      expect(currentPath()).toBe('/calendar?date=2026-12-16');
      expect(router.state.historyAction).toBe('PUSH');
    });

    it('change when a day of the month before or after is chosen in the grid', async () => {
      const { currentPath, router } = await openCalendar();
      await userEvent.click(await findDay('Jan 2, 2027'));
      expect(monthTitle()).toHaveTextContent('January 2027');
      expect(currentPath()).toBe('/calendar?date=2027-01-02');
      expect(router.state.historyAction).toBe('PUSH');
      expect(selected()).toEqual(['Jan 2, 2027']);
    });

    it('show the new month with no numbers of the old one while it loads, and say that it loads', async () => {
      await openCalendar();
      await findDay('Dec 28, 2026, 1 meeting');
      let answer = () => {};
      const answered = new Promise<void>((resolve) => (answer = resolve));
      server.use(
        http.get(
          '/api/calendar',
          async () => {
            await answered;
            return HttpResponse.json({ data: [] });
          },
          { once: true },
        ),
      );
      await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
      expect(monthTitle()).toHaveTextContent('January 2027');
      // Dec 28 is in this grid too: its number belongs to the answer for January.
      expect(day('Dec 28, 2026')).toBeInTheDocument();
      expect(busyDays()).toEqual([]);
      expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
      // Not known yet
      expect(screen.queryByText('No meetings on this day')).not.toBeInTheDocument();
      answer();
      expect(await screen.findByText('No meetings on this day')).toBeInTheDocument();
      await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull());
      // Only the name of the month is read out, not every day of the grid
      expect(monthTitle()).toHaveAttribute('aria-live', 'polite');
      expect(day('Jan 1, 2027').closest('[aria-live]:not([aria-live="off"])')).toBeNull();
    });
  });

  describe('the date in the address', () => {
    it('opens that day and its month', async () => {
      await openCalendar('dan', '/calendar?date=2027-01-05');
      expect(monthTitle()).toHaveTextContent('January 2027');
      expect(selected()).toEqual(['Jan 5, 2027']);
      expect(screen.getByRole('region', { name: 'Tue, Jan 5, 2027' })).toBeInTheDocument();
    });

    it.each(['2026-13-45', '2026-02-30', 'tomorrow', '2026-12-1'])('is today instead of %s, without a step back to it', async (date) => {
      const { currentPath, router } = await openCalendar('dan', `/calendar?date=${date}`);
      expect(currentPath()).toBe('/calendar?date=2026-12-16');
      expect(router.state.historyAction).toBe('REPLACE');
      expect(selected()).toEqual(['Dec 16, 2026']);
    });
  });

  describe('with the keyboard', () => {
    it('reaches the chosen day with Tab, and moves with the arrow keys', async () => {
      const { currentPath } = await openCalendar();
      await findDay('Dec 18, 2026, 1 meeting');
      const today = day('Dec 16, 2026');
      expect(today).toHaveAttribute('tabindex', '0');
      expect(day('Dec 17, 2026')).toHaveAttribute('tabindex', '-1');
      act(() => today.focus());
      await userEvent.keyboard('{ArrowRight}');
      expect(day('Dec 17, 2026')).toHaveFocus();
      expect(selected()).toEqual(['Dec 17, 2026']);
      await userEvent.keyboard('{ArrowDown}');
      expect(day('Dec 24, 2026, 1 meeting')).toHaveFocus();
      expect(currentPath()).toBe('/calendar?date=2026-12-24');
      await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
      expect(day('Dec 16, 2026')).toHaveFocus();
    });

    it('goes into the next month past the last day', async () => {
      const { currentPath, router } = await openCalendar('dan', '/calendar?date=2026-12-31');
      act(() => day('Dec 31, 2026').focus());
      await userEvent.keyboard('{ArrowRight}');
      expect(monthTitle()).toHaveTextContent('January 2027');
      expect(currentPath()).toBe('/calendar?date=2027-01-01');
      expect(router.state.historyAction).toBe('PUSH');
      expect(day('Jan 1, 2027')).toHaveFocus();
    });

    it('keeps the focus on Previous month, Next month and Today as the month changes', async () => {
      await openCalendar();
      const press = async (name: string, month: string) => {
        act(() => screen.getByRole('button', { name }).focus());
        await userEvent.keyboard('{Enter}');
        expect(monthTitle()).toHaveTextContent(month);
        expect(screen.getByRole('button', { name })).toHaveFocus();
      };
      await press('Next month', 'January 2027');
      await press('Previous month', 'December 2026');
      await press('Previous month', 'November 2026');
      await press('Today', 'December 2026');
    });

    it('reads out the new month from a heading that stays', async () => {
      await openCalendar();
      const heading = monthTitle();
      expect(heading).toHaveAttribute('aria-live', 'polite');
      await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
      expect(monthTitle()).toBe(heading);
      expect(heading).toHaveTextContent('January 2027');
    });

    it('takes the focus along to a day of another month', async () => {
      await openCalendar();
      await userEvent.click(day('Jan 1, 2027'));
      expect(monthTitle()).toHaveTextContent('January 2027');
      expect(day('Jan 1, 2027')).toHaveFocus();
    });

    it('keeps the focus on Next month after the chosen day is pressed again', async () => {
      await openCalendar();
      act(() => day('Dec 16, 2026').focus());
      await userEvent.keyboard('{Enter}');
      act(() => screen.getByRole('button', { name: 'Next month' }).focus());
      await userEvent.keyboard('{Enter}');
      expect(monthTitle()).toHaveTextContent('January 2027');
      expect(screen.getByRole('button', { name: 'Next month' })).toHaveFocus();
    });

    it('moves to the start and end of the week with Home and End, and by a month with Page Up and Page Down', async () => {
      const { currentPath } = await openCalendar();
      act(() => day('Dec 16, 2026').focus());
      await userEvent.keyboard('{Home}');
      expect(day('Dec 13, 2026')).toHaveFocus();
      await userEvent.keyboard('{End}');
      expect(day('Dec 19, 2026')).toHaveFocus();
      await userEvent.keyboard('{PageDown}');
      expect(day('Jan 19, 2027')).toHaveFocus();
      expect(currentPath()).toBe('/calendar?date=2027-01-19');
      await userEvent.keyboard('{PageUp}{PageUp}');
      expect(day('Nov 19, 2026')).toHaveFocus();
    });

    it.each(['Alt', 'Control', 'Shift', 'Meta'])('leaves %s with an arrow key to the browser', async (key) => {
      const { currentPath } = await openCalendar();
      act(() => day('Dec 16, 2026').focus());
      await userEvent.keyboard(`{${key}>}{ArrowLeft}{/${key}}`);
      expect(selected()).toEqual(['Dec 16, 2026']);
      expect(currentPath()).toBe('/calendar?date=2026-12-16');
    });

    it('has no other stop in the grid', async () => {
      await openCalendar();
      await findDay('Dec 18, 2026, 1 meeting');
      act(() => screen.getByRole('button', { name: 'Today' }).focus());
      await userEvent.tab();
      expect(day('Dec 16, 2026')).toHaveFocus();
    });
  });

  describe('loading', () => {
    it('tells that the server is waking up while another month takes long (SPEC 10)', async () => {
      await openCalendar();
      await findDay('Dec 18, 2026, 1 meeting');
      server.use(http.get('/api/calendar', () => new Promise<never>(() => {})));
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
      fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
      await act(() => vi.advanceTimersByTimeAsync(4_500));
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(1_000));
      expect(screen.getByText(WAKING)).toBeInTheDocument();
    });

    it('tells that the server is waking up, and tries again by itself (SPEC 10)', async () => {
      await openCalendar();
      await findDay('Dec 18, 2026, 1 meeting');
      server.use(http.get('/api/calendar', () => new HttpResponse(null, { status: 503 }), { once: true }));
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
      fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(screen.getByText(WAKING)).toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(5_000));
      expect(busyDays()).toContain('Dec 28, 2026, 1 meeting');
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    });

    it('can go on to another month while one loads', async () => {
      await openCalendar();
      server.use(http.get('/api/calendar', () => new Promise<never>(() => {})));
      await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
      expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
      expect(monthTitle()).toHaveTextContent('February 2027');
      await userEvent.click(screen.getByRole('button', { name: 'Today' }));
      expect(monthTitle()).toHaveTextContent('December 2026');
    });

    it('tells that the server is waking up once, when the calendar is tried again after a failure (SPEC 10)', async () => {
      const { queryClient } = await openCalendar();
      await findDay('Dec 18, 2026, 1 meeting');
      server.use(http.get('/api/calendar', () => HttpResponse.error(), { once: true }));
      await act(() => queryClient.invalidateQueries());
      expect(await screen.findByText("Couldn't load your calendar")).toBeInTheDocument();
      server.use(http.get('/api/calendar', () => new HttpResponse(null, { status: 503 }), { once: true }));
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(screen.getAllByText(WAKING)).toHaveLength(1);
    });

    it('says that it loads at first', async () => {
      server.use(http.get('/api/calendar', () => new Promise<never>(() => {})));
      await openPage();
      expect(screen.getByRole('region', { name: 'Loading' })).toBeInTheDocument();
    });

    it('says when it cannot, instead of the calendar, and can try again', async () => {
      server.use(http.get('/api/calendar', serverError, { once: true }));
      await openPage();
      expect(await screen.findByText("Couldn't load your calendar")).toBeInTheDocument();
      expect(screen.queryByText(/stack trace/)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Wed, Dec 16, 2026' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(await findDay('Dec 18, 2026, 1 meeting')).toBeInTheDocument();
    });
  });
});
