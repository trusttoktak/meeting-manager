import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { focusManager } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it } from 'vitest';
import { request } from '../../../src/api/client';
import { ids, MOCK_PASSWORD, signInAs } from '../../../src/mocks/db';
import { expectDashboard, logIn, loginButton, logoutButton, PAGE } from '../../auth-steps';
import { renderApp, setupMockApi } from '../../render-app';

const server = setupMockApi();
afterEach(() => focusManager.setFocused(undefined));

const comeBackToTheTab = () => act(() => focusManager.setFocused(true));

/** How /auth/me says that nobody is logged in (SPEC 8): an answer, not a 401 in the console */
const noSession = () => HttpResponse.json({ user: null, permissions: [] });

/** Every page that is opened from now on */
function pathsFrom(router: ReturnType<typeof renderApp>['router']) {
  const paths: string[] = [];
  router.subscribe(({ location }) => {
    if (paths.at(-1) !== location.pathname) paths.push(location.pathname);
  });
  return paths;
}

describe('no session, as /auth/me says it (SPEC 8, R10)', () => {
  it('opens Login for a visitor, without saying that a session expired', async () => {
    server.use(http.get('/api/auth/me', noSession));
    const { currentPath } = renderApp(PAGE);
    await loginButton();
    expect(currentPath()).toBe('/login');
    expect(screen.queryByText('Your session has expired')).not.toBeInTheDocument();
  });

  it('also opens Login when /auth/me answers 401, as a server from before SPEC 8 changed does', async () => {
    server.use(http.get('/api/auth/me', () => HttpResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'x' } }, { status: 401 })));
    const { currentPath } = renderApp(PAGE);
    await loginButton();
    expect(currentPath()).toBe('/login');
    expect(screen.queryByText('Your session has expired')).not.toBeInTheDocument();
  });

  it('counts a 401 from /auth/me as no session when checking a logout whose answer got lost', async () => {
    signInAs(ids.recruiter);
    renderApp(PAGE);
    await logoutButton();
    server.use(
      http.post('/api/auth/logout', () => { signInAs(null); return HttpResponse.error(); }),
      http.get('/api/auth/me', () => HttpResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'x' } }, { status: 401 })),
    );
    await userEvent.click(await logoutButton());
    await loginButton();
    expect(screen.queryByText('You may still be logged in')).not.toBeInTheDocument();
    expect(screen.queryByText('Your session has expired')).not.toBeInTheDocument();
  });

  it('says that the session expired when /auth/me no longer finds the user', async () => {
    signInAs(ids.recruiter);
    const { currentPath } = renderApp(PAGE);
    await logoutButton();
    server.use(http.get('/api/auth/me', noSession));
    comeBackToTheTab();
    expect(await screen.findByText('Your session has expired')).toBeInTheDocument();
    expect(currentPath()).toBe('/login');
  });

  it('says that the session expired when /auth/me answers 401 for a user who was logged in, as a server from before SPEC 8 changed does', async () => {
    signInAs(ids.recruiter);
    const { currentPath } = renderApp(PAGE);
    await logoutButton();
    server.use(http.get('/api/auth/me', () => HttpResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'x' } }, { status: 401 })));
    comeBackToTheTab();
    expect(await screen.findByText('Your session has expired')).toBeInTheDocument();
    expect(currentPath()).toBe('/login');
  });
});

describe('end of a session (SPEC 4, every page)', () => {
  it('sends the user to login with a message when a request finds the session expired', async () => {
    signInAs(ids.recruiter);
    const { currentPath, queryClient } = renderApp(PAGE);
    await logoutButton();
    signInAs(null);
    await act(() => queryClient.fetchQuery({ queryKey: ['meetings'], queryFn: () => request('get', '/meetings') }).catch(() => undefined));
    expect(await screen.findByText('Your session has expired')).toBeInTheDocument();
    expect(currentPath()).toBe('/login');
  });

  it('also sends the user to login when the session is found expired while saving', async () => {
    signInAs(ids.recruiter);
    const { queryClient } = renderApp(PAGE);
    await logoutButton();
    signInAs(null);
    const save = queryClient.getMutationCache().build(queryClient, {
      mutationFn: () => request('patch', '/meetings/{id}', { path: { id: ids.dan }, body: { description: 'x' } }),
    });
    await act(() => save.execute(undefined).catch(() => undefined));
    expect(await screen.findByText('Your session has expired')).toBeInTheDocument();
  });

  it('ignores an answer about the old session that arrives after logout', async () => {
    signInAs(ids.recruiter);
    const { router } = renderApp(PAGE);
    await logoutButton();
    const session = await request('get', '/auth/me');
    let answer = () => {};
    const late = new Promise<void>((resolve) => { answer = resolve; });
    let asked = false;
    server.use(http.get('/api/auth/me', async () => { asked = true; await late; return HttpResponse.json(session); }, { once: true }));
    act(() => focusManager.setFocused(true));
    await waitFor(() => expect(asked).toBe(true));
    await userEvent.click(await logoutButton());
    await loginButton();
    const paths = pathsFrom(router);
    answer();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
    // Not even for a moment somewhere else, and not called expired
    expect(paths).toEqual([]);
    expect(screen.queryByText('Your session has expired')).not.toBeInTheDocument();
  });

  it('keeps the new session when an older session check answers after login', async () => {
    const { router } = renderApp('/login');
    await loginButton();
    let answer = () => {};
    const late = new Promise<void>((resolve) => { answer = resolve; });
    let asked = false;
    server.use(http.get('/api/auth/me', async () => {
      asked = true;
      await late;
      return noSession();
    }, { once: true }));
    act(() => focusManager.setFocused(true));
    await waitFor(() => expect(asked).toBe(true));
    await logIn();
    await logoutButton();
    const paths = pathsFrom(router);
    answer();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
    expect(paths).toEqual([]);
  });

  it('notices an expired session when the user comes back to the tab', async () => {
    signInAs(ids.recruiter);
    renderApp(PAGE);
    await logoutButton();
    signInAs(null);
    act(() => focusManager.setFocused(true));
    expect(await screen.findByText('Your session has expired')).toBeInTheDocument();
  });

  it('logs out without calling it expired, and drops the data of that user', async () => {
    signInAs(ids.recruiter);
    const { queryClient } = renderApp(PAGE);
    await logoutButton();
    queryClient.setQueryData(['meetings'], 'private');
    await userEvent.click(await logoutButton());
    await loginButton();
    expect(screen.queryByText('Your session has expired')).not.toBeInTheDocument();
    expect(queryClient.getQueryData(['meetings'])).toBeUndefined();
    // Nothing about the user stays in the browser
    expect({ ...localStorage }).toEqual({});
    expect({ ...sessionStorage }).toEqual({});
  });
});

describe('a login that is over', () => {
  it('does not hide that the session expired with why it failed before', async () => {
    const { queryClient } = renderApp('/login');
    await logIn('recruiter@example.com', 'wrong');
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password');
    // Logged in in another tab, then back to this one
    signInAs(ids.recruiter);
    comeBackToTheTab();
    await logoutButton();
    signInAs(null);
    await act(() => queryClient.fetchQuery({ queryKey: ['meetings'], queryFn: () => request('get', '/meetings') }).catch(() => undefined));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your session has expired');
    expect(screen.queryByText('Incorrect email or password')).not.toBeInTheDocument();
  });

  it('does not keep the password in memory', async () => {
    const { queryClient } = renderApp('/login');
    await logIn();
    await logoutButton();
    const holdsPassword = () => queryClient.getMutationCache().getAll().some((mutation) => JSON.stringify(mutation.state.variables ?? null).includes(MOCK_PASSWORD));
    await waitFor(() => expect(holdsPassword()).toBe(false));
  });
});

describe('data loaded by one user', () => {
  it('is dropped when the session turns out to belong to someone else', async () => {
    signInAs(ids.recruiter);
    const { queryClient } = renderApp();
    await logoutButton();
    queryClient.setQueryData(['meetings'], 'private');
    signInAs(ids.dan);
    comeBackToTheTab();
    expect(await screen.findByText('Dan')).toBeInTheDocument();
    expect(queryClient.getQueryData(['meetings'])).toBeUndefined();
  });

  it('is dropped when the session expires, because the next one may be of someone else', async () => {
    signInAs(ids.recruiter);
    const { queryClient } = renderApp();
    await logoutButton();
    queryClient.setQueryData(['candidates'], 'private');
    signInAs(null);
    await act(() => queryClient.fetchQuery({ queryKey: ['meetings'], queryFn: () => request('get', '/meetings') }).catch(() => undefined));
    await loginButton();
    expect(queryClient.getQueryData(['candidates'])).toBeUndefined();
  });

  it('is kept when the session still belongs to the same user', async () => {
    signInAs(ids.recruiter);
    const { queryClient } = renderApp();
    await logoutButton();
    queryClient.setQueryData(['meetings'], 'mine');
    const checkedAt = queryClient.getQueryState(['session'])?.dataUpdateCount;
    comeBackToTheTab();
    await waitFor(() => expect(queryClient.getQueryState(['session'])?.dataUpdateCount).not.toBe(checkedAt));
    expect(queryClient.getQueryData(['meetings'])).toBe('mine');
  });
});

describe('a login always opens the dashboard (SPEC 3)', () => {
  async function expectDashboardAfterLogin(currentPath: () => string) {
    await logIn('dan@example.com');
    await logoutButton();
    await expectDashboard(currentPath);
  }

  it('after a logout, also after going back to the page', async () => {
    signInAs(ids.recruiter);
    const { router, currentPath } = renderApp(PAGE);
    await logoutButton();
    await act(() => router.navigate('/'));
    await userEvent.click(await logoutButton());
    await loginButton();
    await act(() => router.navigate(-1));
    await waitFor(() => expect(currentPath()).toBe('/login'));
    expect(screen.queryByText('Your session has expired')).not.toBeInTheDocument();
    await expectDashboardAfterLogin(currentPath);
  });

  it('after the session expired', async () => {
    signInAs(ids.recruiter);
    const { currentPath } = renderApp(PAGE);
    await logoutButton();
    signInAs(null);
    comeBackToTheTab();
    await screen.findByText('Your session has expired');
    await expectDashboardAfterLogin(currentPath);
  });

  it('after a logout whose answer got lost, which is not called expired', async () => {
    signInAs(ids.recruiter);
    server.use(http.post('/api/auth/logout', () => { signInAs(null); return HttpResponse.error(); }));
    const { currentPath } = renderApp(PAGE);
    await userEvent.click(await logoutButton());
    await loginButton();
    expect(screen.queryByText('Your session has expired')).not.toBeInTheDocument();
    await expectDashboardAfterLogin(currentPath);
  });

  it('after a logout that could not be checked until the connection came back', async () => {
    signInAs(ids.recruiter);
    const { currentPath } = renderApp(PAGE);
    await logoutButton();
    server.use(
      http.post('/api/auth/logout', () => { signInAs(null); return HttpResponse.error(); }),
      http.get('/api/auth/me', () => HttpResponse.error(), { once: true }),
    );
    await userEvent.click(await logoutButton());
    await screen.findByText('You may still be logged in');
    comeBackToTheTab();
    await expectDashboardAfterLogin(currentPath);
  });
});
