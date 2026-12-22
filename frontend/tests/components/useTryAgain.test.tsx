import { focusManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { db, ids, signInAs } from '../../src/mocks/db';
import { card, NEXT, openCandidate } from '../candidate-steps';
import { choice } from '../meeting-form-steps';
import { renderApp, setupMockApi } from '../render-app';

const server = setupMockApi();
afterEach(() => focusManager.setFocused(undefined));

const serverError = () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'stack trace' } }, { status: 500 });
const tryAgain = () => screen.getByRole('button', { name: /Try again$/ });
const title = (name: string) => screen.getByRole('heading', { name, level: 1 });
const meetingOfAlice = () => db.meetings.find((meeting) => meeting.candidateId === ids.alice && meeting.description !== null)?.id ?? '';

/** Answers that wait until they are let go */
function hold(path: string, answer: () => Response | undefined) {
  // Or the failure from before answers, when this one leaves it to the mock API.
  server.resetHandlers();
  const held = { asked: 0, letGo: () => {} };
  const gate = new Promise<void>((resolve) => { held.letGo = resolve; });
  server.use(http.get(path, async () => { held.asked += 1; await gate; return answer(); }));
  return held;
}

async function pressTryAgain(button = tryAgain()) {
  act(() => button.focus());
  await userEvent.keyboard('{Enter}');
}

describe('the keyboard after "Try again" (SPEC 4, every page)', () => {
  const pages: [page: string, path: () => string, api: string, heading: string, user?: null][] = [
    ['Dashboard', () => '/', '/api/meetings', 'Upcoming Meetings'],
    ['Candidate Summary', () => `/candidates/${ids.alice}`, '/api/candidates/:id', 'Alice'],
    ['Team', () => '/team', '/api/users', 'Team'],
    ['My Calendar', () => '/calendar', '/api/calendar', 'My Calendar'],
    ['Edit Meeting', () => `/meetings/${meetingOfAlice()}/edit`, '/api/meetings/:id', 'Edit Meeting'],
    ['the next round', () => `/meetings/new?candidateId=${ids.alice}`, '/api/candidates/:id', 'Schedule a New Meeting'],
    ['Login', () => '/login', '/api/auth/me', 'Candidate Meeting Scheduler', null],
    ['Sign Up', () => '/signup', '/api/auth/me', 'Create your account', null],
  ];

  it.each(pages)('goes back to the button of %s when it fails again, and to the title once it works', async (_, path, api, heading, user) => {
    signInAs(user === null ? null : ids.recruiter);
    server.use(http.get(api, serverError));
    renderApp(path());
    await screen.findByRole('button', { name: /Try again$/ });

    const again = hold(api, serverError);
    await pressTryAgain();
    await waitFor(() => expect(again.asked).toBe(1));
    again.letGo();
    await waitFor(() => expect(tryAgain()).toHaveFocus());

    server.resetHandlers();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(title(heading)).toHaveFocus());
    expect(screen.queryByRole('button', { name: /Try again$/ })).not.toBeInTheDocument();
  });

  it.each([
    ['the dashboard', () => '/', 'Upcoming Meetings'],
    ['a page that has to load too', () => `/candidates/${ids.alice}`, 'Alice'],
  ])('goes to the main part of %s once the session works, as there is no title yet', async (_, path, heading) => {
    signInAs(ids.recruiter);
    server.use(http.get('/api/auth/me', serverError));
    renderApp(path());
    await screen.findByRole('button', { name: /Try again$/ });
    const again = hold('/api/auth/me', serverError);
    await pressTryAgain();
    await waitFor(() => expect(again.asked).toBe(1));
    again.letGo();
    await waitFor(() => expect(tryAgain()).toHaveFocus());
    server.resetHandlers();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('heading', { name: heading, level: 1 });
    expect(screen.getByRole('main')).toHaveFocus();
    expect(screen.getByRole('main')).toContainElement(title(heading));
  });

  it('goes to the main part of the page once the session works, also after a key that the user presses while it loads', async () => {
    signInAs(ids.recruiter);
    server.use(http.get('/api/auth/me', serverError));
    renderApp('/');
    await screen.findByRole('button', { name: /Try again$/ });
    const again = hold('/api/auth/me', () => undefined);
    await pressTryAgain();
    await waitFor(() => expect(again.asked).toBe(1));
    expect(screen.getByRole('main')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    again.letGo();
    await screen.findByRole('heading', { name: 'Upcoming Meetings', level: 1 });
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  });

  it.each([
    ['My Calendar, after a month that could not be loaded', '/calendar?date=2026-12-16', '/api/calendar', 'My Calendar',
      () => userEvent.click(screen.getByRole('button', { name: 'Next month' }))],
    ['the dashboard, after a search that could not be loaded', '/', '/api/meetings', 'Upcoming Meetings',
      () => userEvent.type(screen.getByRole('searchbox', { name: 'Search candidate or title' }), 'Hiro')],
  ])('goes back to the button of %s when it fails again, while what was shown before stands in', async (_, path, api, heading, change) => {
    signInAs(ids.recruiter);
    const app = renderApp(path);
    await screen.findByRole('heading', { name: heading, level: 1 });
    await waitFor(() => expect(app.queryClient.isFetching()).toBe(0));
    server.use(http.get(api, serverError));
    await change();
    await screen.findByRole('button', { name: /Try again$/ });
    const again = hold(api, serverError);
    await pressTryAgain();
    await waitFor(() => expect(again.asked).toBe(1));
    again.letGo();
    await waitFor(() => expect(tryAgain()).toHaveFocus());
    server.resetHandlers();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('button', { name: /Try again$/ })).not.toBeInTheDocument());
    await waitFor(() => expect(title(heading)).toHaveFocus());
  });

  it.each([
    ['Login, for someone who is not logged in', '/', null, 'Candidate Meeting Scheduler'],
    ['the dashboard from Login, for someone who is', '/login', ids.recruiter, 'Upcoming Meetings'],
    ['the dashboard from Sign Up, for someone who is', '/signup', ids.recruiter, 'Upcoming Meetings'],
  ])('goes along to %s', async (_, path, user, heading) => {
    signInAs(user);
    server.use(http.get('/api/auth/me', serverError));
    renderApp(path);
    await screen.findByRole('button', { name: /Try again$/ });
    server.resetHandlers();
    await pressTryAgain();
    await screen.findByRole('heading', { name: heading, level: 1 });
    await waitFor(() => expect(document.body).not.toHaveFocus());
    expect([title(heading), screen.getByRole('main')]).toContain(document.activeElement);
  });

  const reloads: [page: string, path: () => string, api: string, key: string, heading: string][] = [
    ['Dashboard', () => '/', '/api/meetings', 'meetings', 'Upcoming Meetings'],
    ['Candidate Summary', () => `/candidates/${ids.alice}`, '/api/candidates/:id', 'candidates', 'Alice'],
    ['Team', () => '/team', '/api/users', 'users', 'Team'],
  ];

  /** A page that shows what it has, as it could not be loaded again */
  async function openWithFailedReload([, path, api, key, heading]: (typeof reloads)[number]) {
    signInAs(ids.recruiter);
    const app = renderApp(path());
    await screen.findByRole('heading', { name: heading, level: 1 });
    await waitFor(() => expect(app.queryClient.isFetching()).toBe(0));
    server.use(http.get(api, serverError));
    await act(() => app.queryClient.invalidateQueries({ queryKey: [key] }));
    await screen.findByRole('button', { name: /Try again$/ });
    return app;
  }

  describe.each(reloads)('above the data of %s that stays in view', (...page) => {
    const [, , api, , heading] = page;

    it('stays on the button when it fails again, and goes to the title once it works', async () => {
      const { queryClient } = await openWithFailedReload(page);
      const again = hold(api, serverError);
      await pressTryAgain();
      await waitFor(() => expect(again.asked).toBe(1));
      expect(tryAgain()).toHaveFocus();
      again.letGo();
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(tryAgain()).toHaveFocus();
      server.resetHandlers();
      await userEvent.keyboard('{Enter}');
      await waitFor(() => expect(title(heading)).toHaveFocus());
    });

    it('waits at the title while the server wakes up, which takes the button away', async () => {
      await openWithFailedReload(page);
      act(() => tryAgain().focus());
      let isDone = false;
      server.use(http.get(api, () => (isDone ? serverError() : new HttpResponse(null, { status: 503 }))));
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
      act(() => tryAgain().click());
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(screen.queryByRole('button', { name: /Try again$/ })).not.toBeInTheDocument();
      expect(title(heading)).toHaveFocus();
      isDone = true;
      await act(() => vi.advanceTimersByTimeAsync(5_500));
      expect(tryAgain()).toHaveFocus();
    });

    it('stays where the user has gone while it loads', async () => {
      await openWithFailedReload(page);
      const again = hold(api, () => undefined);
      await pressTryAgain();
      await waitFor(() => expect(again.asked).toBe(1));
      const logout = screen.getByRole('button', { name: 'Logout' });
      act(() => logout.focus());
      again.letGo();
      await waitFor(() => expect(screen.queryByRole('button', { name: /Try again$/ })).not.toBeInTheDocument());
      expect(logout).toHaveFocus();
    });

    it('does not move when the button was not used', async () => {
      await openWithFailedReload(page);
      server.resetHandlers();
      act(() => focusManager.setFocused(true));
      await waitFor(() => expect(screen.queryByRole('button', { name: /Try again$/ })).not.toBeInTheDocument());
      expect(document.body).toHaveFocus();
    });

    it('goes to the title once it works, also after keys that the user presses meanwhile on the busy button', async () => {
      await openWithFailedReload(page);
      const again = hold(api, () => undefined);
      await pressTryAgain();
      await waitFor(() => expect(again.asked).toBe(1));
      expect(tryAgain()).toHaveFocus();
      // Impatient, or scrolling on
      await userEvent.keyboard('{Enter}{ArrowDown}');
      again.letGo();
      await waitFor(() => expect(screen.queryByRole('button', { name: /Try again$/ })).not.toBeInTheDocument());
      await waitFor(() => expect(title(heading)).toHaveFocus());
    });

    it('lets go once it has failed again and the user clicks elsewhere on the page', async () => {
      const { queryClient } = await openWithFailedReload(page);
      const again = hold(api, serverError);
      await pressTryAgain();
      await waitFor(() => expect(again.asked).toBe(1));
      again.letGo();
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(tryAgain()).toHaveFocus();
      // Text, which does not take the keyboard
      await userEvent.click(title(heading));
      expect(document.body).toHaveFocus();
      const later = hold(api, () => undefined);
      act(() => focusManager.setFocused(true));
      await waitFor(() => expect(later.asked).toBe(1));
      expect(document.body).toHaveFocus();
      later.letGo();
      await waitFor(() => expect(screen.queryByRole('button', { name: /Try again$/ })).not.toBeInTheDocument());
      expect(document.body).toHaveFocus();
    });
  });

  it('keeps the title for the keyboard while the user is in another tab or window', async () => {
    await openWithFailedReload(['Team', () => '/team', '/api/users', 'users', 'Team']);
    server.resetHandlers();
    await pressTryAgain();
    await waitFor(() => expect(title('Team')).toHaveFocus());
    // What a browser does when its window is left: "blur", while the keyboard stays there for when the user comes back
    act(() => void title('Team').dispatchEvent(new FocusEvent('blur')));
    expect(title('Team')).toHaveFocus();
    // Without it, the browser takes the keyboard back to the top of the page.
    expect(title('Team')).toHaveAttribute('tabindex', '-1');
    await userEvent.tab();
    expect(title('Team')).not.toHaveFocus();
    expect(title('Team')).not.toHaveAttribute('tabindex');
  });

  it('stays where the user has gone while a page without data loads', async () => {
    signInAs(ids.recruiter);
    server.use(http.get('/api/candidates/:id', serverError));
    renderApp(`/candidates/${ids.alice}`);
    await screen.findByRole('button', { name: /Try again$/ });
    const again = hold('/api/candidates/:id', () => undefined);
    await pressTryAgain();
    await waitFor(() => expect(again.asked).toBe(1));
    const logout = screen.getByRole('button', { name: 'Logout' });
    act(() => logout.focus());
    again.letGo();
    await screen.findByRole('heading', { name: 'Alice', level: 1 });
    expect(logout).toHaveFocus();
  });

  it('can be taken from the title like before, without a stop there for the Tab key or the mouse', async () => {
    await openWithFailedReload(['Team', () => '/team', '/api/users', 'users', 'Team']);
    server.resetHandlers();
    await pressTryAgain();
    await waitFor(() => expect(title('Team')).toHaveFocus());
    await userEvent.tab();
    expect(title('Team')).not.toHaveFocus();
    expect(title('Team')).not.toHaveAttribute('tabindex');
  });

  it('stays in the activity of a meeting, as only that is loaded again', async () => {
    await openCandidate();
    server.use(http.get('/api/meetings/:id/activity', serverError));
    const toggle = card(NEXT).getByRole('button', { name: /^Activity/ });
    await userEvent.click(toggle);
    await card(NEXT).findByText("Couldn't load the activity");
    // Named after the meeting, like the other buttons of the card (SPEC 4, every page)
    const retry = () => card(NEXT).getByRole('button', { name: /^Try again: / });
    const again = hold('/api/meetings/:id/activity', serverError);
    await pressTryAgain(retry());
    await waitFor(() => expect(again.asked).toBe(1));
    again.letGo();
    await waitFor(() => expect(retry()).toHaveFocus());
    server.resetHandlers();
    await userEvent.keyboard('{Enter}');
    const entry = await card(NEXT).findByText(/created the meeting/);
    expect(document.activeElement).toContainElement(entry);
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')).toContainElement(document.activeElement as HTMLElement);
  });

  it('goes to the name of the candidate when the button goes away, as what was typed is still to be searched', async () => {
    signInAs(ids.recruiter);
    const searches: (string | null)[] = [];
    let letGo = () => {};
    const gate = new Promise<void>((resolve) => { letGo = resolve; });
    server.use(http.get('/api/candidates', async ({ request }) => {
      const q = new URL(request.url).searchParams.get('q');
      searches.push(q);
      // The name that was typed is answered later, while the one before fails at once.
      if (q === 'ali') await gate;
      return serverError();
    }));
    renderApp('/meetings/new');
    await screen.findByRole('heading', { name: 'Schedule a New Meeting', level: 1 });
    await userEvent.click(choice('Candidate Name'));
    await screen.findByText("Couldn't load candidates");
    await userEvent.keyboard('ali');
    expect(searches).not.toContain('ali');
    await pressTryAgain();
    await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
    expect(document.body).not.toHaveFocus();
    expect([choice('Candidate Name'), screen.queryByRole('button', { name: /Try again$/ })]).toContain(document.activeElement);
    // Asked for the name only after "Try again", which took the button away meanwhile
    expect(searches.at(-1)).toBe('ali');
    expect(screen.queryByRole('button', { name: /Try again$/ })).not.toBeInTheDocument();
    expect(choice('Candidate Name')).toHaveFocus();
    letGo();
    await screen.findByText("Couldn't load candidates");
  });

  describe.each([
    ['Interviewers', '/api/interviewers', "Couldn't load interviewers"],
    ['Candidate Name', '/api/candidates', "Couldn't load candidates"],
  ])('at the field %s', (name, api, failed) => {
    async function openFailed() {
      signInAs(ids.recruiter);
      const searches: (string | null)[] = [];
      server.use(http.get(api, ({ request }) => { searches.push(new URL(request.url).searchParams.get('q')); return serverError(); }));
      renderApp('/meetings/new');
      await screen.findByRole('heading', { name: 'Schedule a New Meeting', level: 1 });
      if (name === 'Candidate Name') {
        await userEvent.type(choice(name), 'ali');
        // Not the search without a name, which fails too
        await waitFor(() => expect(searches).toContain('ali'));
      }
      await screen.findByText(failed);
    }

    it('goes back to the button when it fails again, and to the field once it works', async () => {
      await openFailed();
      const again = hold(api, serverError);
      await pressTryAgain();
      await waitFor(() => expect(again.asked).toBe(1));
      again.letGo();
      await waitFor(() => expect(tryAgain()).toHaveFocus());
      server.resetHandlers();
      await userEvent.keyboard('{Enter}');
      await waitFor(() => expect(screen.queryByText(failed)).not.toBeInTheDocument());
      await waitFor(() => expect(choice(name)).toHaveFocus());
    });

    it('goes back to the button, and asks only once, when it fails at once as without a network', async () => {
      await openFailed();
      const real = globalThis.fetch;
      let asked = 0;
      const fetching = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
        const { pathname } = new URL(input instanceof Request ? input.url : input, location.href);
        if (pathname !== api) return real(input, init);
        asked += 1;
        return Promise.reject(new TypeError('Failed to fetch'));
      });
      await pressTryAgain();
      await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
      fetching.mockRestore();
      expect(asked).toBe(1);
      expect(tryAgain()).toHaveFocus();
    });

    it('stays in the field when the user types there while it loads', async () => {
      await openFailed();
      const again = hold(api, serverError);
      await pressTryAgain();
      await waitFor(() => expect(again.asked).toBe(1));
      expect(choice(name)).toHaveFocus();
      await userEvent.keyboard('c');
      again.letGo();
      await screen.findByText(failed);
      expect(choice(name)).toHaveFocus();
    });

    it('stays in the field when the user clicks there while it loads', async () => {
      await openFailed();
      const again = hold(api, serverError);
      await pressTryAgain();
      await waitFor(() => expect(again.asked).toBe(1));
      expect(choice(name)).toHaveFocus();
      await userEvent.click(choice(name));
      again.letGo();
      await screen.findByText(failed);
      expect(choice(name)).toHaveFocus();
    });
  });
});
