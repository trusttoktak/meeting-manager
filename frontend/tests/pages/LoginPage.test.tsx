import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { request } from '../../src/api/client';
import { db, ids, MOCK_PASSWORD, signInAs } from '../../src/mocks/db';
import { expectDashboard, logIn, loginButton, logoutButton } from '../auth-steps';
import { renderApp, setupMockApi } from '../render-app';

const server = setupMockApi();

describe('login (SPEC 3, 4.1)', () => {
  it('opens the dashboard after a direct visit to /login', async () => {
    const { currentPath } = renderApp('/login');
    await logIn();
    await logoutButton();
    await expectDashboard(currentPath);
  });

  it('sends someone who is logged in from /login to the dashboard', async () => {
    signInAs(ids.dan);
    const { currentPath } = renderApp('/login');
    await logoutButton();
    await expectDashboard(currentPath);
  });

  it.each([
    ['a wrong password', 'recruiter@example.com', 'nope', 'Incorrect email or password'],
    ['an unknown email', 'nobody@example.com', MOCK_PASSWORD, 'Incorrect email or password'],
    ['an account waiting for approval (R10)', 'nok@example.com', MOCK_PASSWORD, 'Your account is waiting for approval.'],
  ])('explains %s and keeps what was typed', async (_, email, password, text) => {
    renderApp('/login');
    await logIn(email, password);
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(screen.getByLabelText('Email')).toHaveValue(email);
    expect(screen.getByLabelText('Password')).toHaveValue(password);
  });

  it('is named "Login" again once a login is refused, without the icon of the wait (SPEC 4, every page; WCAG 2.5.3)', async () => {
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    server.use(http.post('/api/auth/login', async () => { await gate; return undefined; }));
    renderApp('/login');
    await logIn('nok@example.com', MOCK_PASSWORD);
    // The answer comes right after the button has started to show that it waits.
    expect(await within(await loginButton()).findByRole('img', { name: 'loading' })).toBeInTheDocument();
    answer();
    expect(await screen.findByRole('alert')).toHaveTextContent('Your account is waiting for approval.');
    expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled();
  });

  it('R10: tells that an account is disabled', async () => {
    const dan = db.users.find((user) => user.id === ids.dan);
    if (dan) dan.status = 'DISABLED';
    renderApp('/login');
    await logIn('dan@example.com');
    expect(await screen.findByRole('alert')).toHaveTextContent('Your account has been disabled.');
  });

  it('asks for both fields before sending anything', async () => {
    let calls = 0;
    server.use(http.post('/api/auth/login', () => { calls += 1; return HttpResponse.error(); }));
    renderApp('/login');
    await userEvent.click(await loginButton());
    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(calls).toBe(0);
  });

  it.each([
    ['an address that is not valid', 'not-an-email', 'Enter a valid email address'],
    ['only spaces', '   ', 'Enter your email'],
    ['an address that the API does not accept either', 'dan!@example.com', 'Enter a valid email address'],
  ])('does not send %s as the email', async (_, email, text) => {
    let calls = 0;
    server.use(http.post('/api/auth/login', () => { calls += 1; return HttpResponse.error(); }));
    renderApp('/login');
    await logIn(email, 'x');
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(calls).toBe(0);
  });

  it('accepts an email that was pasted with spaces around it', async () => {
    renderApp('/login');
    await logIn('  dan@example.com ');
    expect(await logoutButton()).toBeInTheDocument();
  });

  describe('when the user goes back while a login is being sent, and returns to this page', () => {
    async function goBackDuringLogin(answer: () => Response) {
      let calls = 0;
      let finish = () => {};
      const gate = new Promise<void>((resolve) => { finish = resolve; });
      signInAs(ids.recruiter);
      const { router, currentPath } = renderApp('/candidates/123');
      await logoutButton();
      await act(() => router.navigate('/'));
      await userEvent.click(await logoutButton());
      server.use(http.post('/api/auth/login', async () => { calls += 1; await gate; return answer(); }));
      await logIn();
      await act(() => router.navigate(-1));
      await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue(''));
      expect(currentPath()).toBe('/login');
      return { finish, calls: () => calls };
    }

    it('still shows that it is being sent, then why it failed', async () => {
      const { finish, calls } = await goBackDuringLogin(() =>
        HttpResponse.json({ error: { code: 'INVALID_CREDENTIALS', message: 'x' } }, { status: 401 }));
      expect(screen.getByRole('button', { name: /loading/ })).toHaveTextContent('Login');
      finish();
      expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password');
      expect(calls()).toBe(1);
    });

    it('can send it again after the first one failed', async () => {
      const { finish } = await goBackDuringLogin(() => HttpResponse.error());
      finish();
      await screen.findByRole('alert');
      server.resetHandlers();
      await logIn();
      expect(await logoutButton()).toBeInTheDocument();
    });
  });

  it('can be sent while something from before the session ended is still being saved', async () => {
    const { queryClient } = renderApp('/login');
    await loginButton();
    void queryClient.getMutationCache().build(queryClient, { mutationFn: () => new Promise<never>(() => {}) }).execute(undefined);
    await logIn();
    expect(await logoutButton()).toBeInTheDocument();
  });

  it('shows the details of a validation error under the field', async () => {
    server.use(http.post('/api/auth/login', () =>
      HttpResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'x', details: [{ field: 'email', message: 'This email is not valid.' }] } }, { status: 400 })));
    renderApp('/login');
    await logIn();
    expect(await screen.findByText('This email is not valid.')).toBeInTheDocument();
  });

  it('does not say again that the session expired while a new try is being sent', async () => {
    signInAs(ids.recruiter);
    const { queryClient } = renderApp('/');
    await logoutButton();
    signInAs(null);
    await act(() => queryClient.fetchQuery({ queryKey: ['meetings'], queryFn: () => request('get', '/meetings') }).catch(() => undefined));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your session has expired');
    await logIn('recruiter@example.com', 'wrong');
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password');
    let finish = () => {};
    const gate = new Promise<void>((resolve) => { finish = resolve; });
    server.use(http.post('/api/auth/login', async () => { await gate; return HttpResponse.json({ error: { code: 'INVALID_CREDENTIALS', message: 'x' } }, { status: 401 }); }));
    await userEvent.click(await loginButton());
    await screen.findByRole('button', { name: /loading/ });
    expect(screen.queryByText('Your session has expired')).not.toBeInTheDocument();
    finish();
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password');
  });

  it('shows and hides the password', async () => {
    renderApp('/login');
    await loginButton();
    const field = screen.getByLabelText('Password');
    expect(field).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(field).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(field).toHaveAttribute('type', 'password');
  });

  it('cannot be sent twice', async () => {
    let calls = 0;
    let finish = () => {};
    const gate = new Promise<void>((resolve) => { finish = resolve; });
    server.use(http.post('/api/auth/login', async () => { calls += 1; await gate; return HttpResponse.error(); }));
    renderApp('/login');
    await logIn();
    await userEvent.type(screen.getByLabelText('Password'), '{Enter}');
    await userEvent.click(screen.getByRole('button', { name: /Login/ }));
    finish();
    await screen.findByRole('alert');
    expect(calls).toBe(1);
  });

  it('is sent once when the form is submitted again before the button reacts', async () => {
    let calls = 0;
    server.use(http.post('/api/auth/login', () => { calls += 1; return new Promise<never>(() => {}); }));
    const { queryClient } = renderApp('/login');
    await loginButton();
    await userEvent.type(screen.getByLabelText('Email'), 'dan@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'x');
    const form = screen.getByLabelText<HTMLInputElement>('Password').form;
    // Again the moment the first one starts, before anything is rendered
    const stop = queryClient.getMutationCache().subscribe(({ type }) => {
      if (type !== 'added') return;
      stop();
      form?.requestSubmit();
    });
    await act(async () => {
      form?.requestSubmit();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(calls).toBe(1);
  });

  it('can be completed with the keyboard', async () => {
    const { currentPath } = renderApp('/login');
    await loginButton();
    await userEvent.click(screen.getByLabelText('Email'));
    await userEvent.keyboard(`dan@example.com{Tab}${MOCK_PASSWORD}{Enter}`);
    await logoutButton();
    await expectDashboard(currentPath);
  });
});
