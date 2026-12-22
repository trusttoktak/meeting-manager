import { act, fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ids, signInAs } from '../../src/mocks/db';
import { renderApp, setupMockApi } from '../render-app';
import { stubDevice } from '../system-theme';

const WAKING = 'Waking up the server, this can take about a minute';
const UNREACHABLE = "We couldn't reach the server. Please try again.";
const server = setupMockApi();
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
});

/** Moves the clock and lets finished requests reach the screen. */
async function pass(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
    for (let turn = 0; turn < 20; turn += 1) await new Promise((resolve) => setImmediate(resolve));
    await vi.advanceTimersByTimeAsync(0);
  });
}

const badGateway = () => new HttpResponse('<h1>Bad gateway</h1>', { status: 502, headers: { 'Content-Type': 'text/html' } });

describe('a server that is waking up (SPEC 10)', () => {
  it('explains the wait after 5 seconds, then opens the page', async () => {
    signInAs(ids.dan);
    let wake = () => {};
    const asleep = new Promise<void>((resolve) => { wake = resolve; });
    server.use(http.get('/api/auth/me', async () => { await asleep; }, { once: true }));
    renderApp();
    await pass(4_900);
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    await pass(200);
    expect(screen.getByText(WAKING)).toBeInTheDocument();
    // A screen reader may hold back what changes inside a busy region.
    expect(screen.getByText(WAKING).closest('[aria-busy="true"]')).toBeNull();
    expect(screen.getByRole('main')).toContainElement(screen.getByText(WAKING));
    await pass(60_000);
    expect(screen.getByText(WAKING)).toBeInTheDocument();
    wake();
    await pass(10);
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
  });

  it.each([502, 503, 504])('explains a %i right away and retries a GET by itself', async (status) => {
    signInAs(ids.dan);
    let calls = 0;
    server.use(http.get('/api/auth/me', () => {
      calls += 1;
      return calls <= 3 ? new HttpResponse('<h1>Not ready</h1>', { status }) : undefined;
    }));
    renderApp();
    await pass(100);
    expect(screen.getByText(WAKING)).toBeInTheDocument();
    for (let wait = 0; wait < 4; wait += 1) await pass(5_000);
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
    expect(calls).toBe(4);
  });

  it('retries a GET by itself when the connection drops after more than 5 seconds', async () => {
    signInAs(ids.dan);
    let calls = 0;
    let drop = () => {};
    const dropped = new Promise<void>((resolve) => { drop = resolve; });
    server.use(http.get('/api/auth/me', async () => { calls += 1; await dropped; return HttpResponse.error(); }, { once: true }));
    renderApp();
    await pass(7_000);
    drop();
    await pass(100);
    expect(screen.getByText(WAKING)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    await pass(5_000);
    await pass(100);
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
    expect(calls).toBe(1);
  });

  it('leaves it to the user when the connection drops before 5 seconds', async () => {
    let calls = 0;
    let drop = () => {};
    const dropped = new Promise<void>((resolve) => { drop = resolve; });
    server.use(http.get('/api/auth/me', async () => { calls += 1; await dropped; return HttpResponse.error(); }));
    renderApp();
    await pass(4_000);
    drop();
    await pass(30_000);
    expect(calls).toBe(1);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
  });

  it('never repeats a login whose connection drops after more than 5 seconds', async () => {
    let calls = 0;
    let drop = () => {};
    const dropped = new Promise<void>((resolve) => { drop = resolve; });
    server.use(http.post('/api/auth/login', async () => { calls += 1; await dropped; return HttpResponse.error(); }));
    renderApp('/login');
    await pass(100);
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'dan@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    await pass(7_000);
    drop();
    await pass(60_000);
    await pass(1_000);
    expect(calls).toBe(1);
    expect(screen.getByRole('alert')).toHaveTextContent(UNREACHABLE);
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    // The next try starts counting from zero.
    server.use(http.post('/api/auth/login', () => new Promise<never>(() => {})));
    fireEvent.click(screen.getByRole('button', { name: /Login$/ }));
    await pass(1_000);
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
  });

  it.each(['/', '/login'])('keeps the theme switch on %s while it waits', async (path) => {
    server.use(http.get('/api/auth/me', () => new Promise<never>(() => {})));
    renderApp(path);
    await pass(100);
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument();
  });

  it('gives up after a while and lets the user try again', async () => {
    signInAs(ids.dan);
    let awake = false;
    server.use(http.get('/api/auth/me', () => (awake ? undefined : badGateway())));
    renderApp();
    for (let wait = 0; wait < 40; wait += 1) await pass(5_000);
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(UNREACHABLE);
    awake = true;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await pass(100);
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
  });

  it('does not retry a contract error', async () => {
    let calls = 0;
    server.use(http.get('/api/auth/me', () => {
      calls += 1;
      return HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'stack trace' } }, { status: 500 });
    }));
    renderApp();
    await pass(30_000);
    expect(calls).toBe(1);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByText(/stack trace/)).not.toBeInTheDocument();
    expect(screen.getByText('Something went wrong. Please try again.')).toBeInTheDocument();
    expect(screen.queryByText(/Check your connection/)).not.toBeInTheDocument();
  });

  it('never repeats a login by itself, and asks the user to', async () => {
    let calls = 0;
    server.use(http.post('/api/auth/login', () => { calls += 1; return badGateway(); }));
    renderApp('/login');
    await pass(100);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'dan@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    await pass(60_000);
    expect(calls).toBe(1);
    expect(screen.getByRole('alert')).toHaveTextContent(UNREACHABLE);
    // The icon of an error, as it is for any other server that cannot be reached
    expect(within(screen.getByRole('alert')).getByRole('img', { name: 'close-circle' })).toBeInTheDocument();
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled();
  });

  describe.each([['desktop', false], ['mobile', true]])('logout on %s', (_, mobile) => {
    const pressLogout = async (before = () => {}) => {
      stubDevice({ mobile });
      signInAs(ids.dan);
      renderApp();
      await pass(100);
      if (mobile) {
        fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
        await pass(500);
      }
      before();
      fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    };

    it('explains a wait of more than 5 seconds', async () => {
      server.use(http.post('/api/auth/logout', () => new Promise<never>(() => {})));
      await pressLogout();
      await pass(4_000);
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
      await pass(2_000);
      expect(screen.getByText(WAKING)).toBeVisible();
    });

    it('keeps saying that a 502 did not log the user out, without repeating it', async () => {
      let calls = 0;
      server.use(http.post('/api/auth/logout', () => { calls += 1; return badGateway(); }));
      await pressLogout();
      await pass(60_000);
      expect(calls).toBe(1);
      expect(screen.getByText('You are still logged in')).toBeVisible();
      expect(screen.getByText(UNREACHABLE)).toBeVisible();
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Logout' })).toBeEnabled();
    });

    it('waits for the server to find out whether a 502 logged the user out', async () => {
      await pressLogout(() => {
        let checks = 0;
        server.use(
          http.post('/api/auth/logout', () => { signInAs(null); return badGateway(); }),
          http.get('/api/auth/me', () => { checks += 1; return checks <= 2 ? badGateway() : undefined; }),
        );
      });
      await pass(6_000);
      expect(screen.queryByText(/still (be )?logged in/)).not.toBeInTheDocument();
      expect(screen.getByText(WAKING)).toBeVisible();
      for (let wait = 0; wait < 3; wait += 1) await pass(5_000);
      expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
    });

    it('explains a 502 at once, while it finds out whether that logged the user out', async () => {
      await pressLogout(() => {
        server.use(
          http.post('/api/auth/logout', badGateway),
          http.get('/api/auth/me', () => new Promise<never>(() => {})),
        );
      });
      await pass(1_000);
      expect(screen.getByText(WAKING)).toBeVisible();
    });

    it('explains a 502 at once when it is the answer to whether the user was logged out', async () => {
      await pressLogout(() => {
        server.use(
          // Not a sign of a server that wakes up by itself
          http.post('/api/auth/logout', () => HttpResponse.error()),
          http.get('/api/auth/me', badGateway),
        );
      });
      await pass(1_000);
      expect(screen.getByText(WAKING)).toBeVisible();
    });
  });

  it('explains a login that takes more than 5 seconds', async () => {
    server.use(http.post('/api/auth/login', () => new Promise<never>(() => {})));
    renderApp('/login');
    await pass(100);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'dan@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    await pass(4_000);
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    await pass(2_000);
    expect(screen.getByText(WAKING)).toBeInTheDocument();
  });
});
