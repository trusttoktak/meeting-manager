import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { WAKING_MESSAGE } from '../../src/api/errors';
import type { RegisterInput } from '../../src/api/types';
import { db, ids, signInAs } from '../../src/mocks/db';
import { expectDashboard, loginButton, logoutButton } from '../auth-steps';
import { errorOf } from '../meeting-form-steps';
import { renderApp, setupMockApi } from '../render-app';

const server = setupMockApi();

const GOOD = 'Abcdefg1!';
/** By its label, which ends in the mark of a required field */
const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}\\*?$`));
const signUpButton = () => screen.getByRole('button', { name: /Sign Up$/ });

async function open() {
  const app = renderApp('/signup');
  await screen.findByRole('heading', { name: 'Create your account', level: 1 });
  return app;
}

async function fill({ name = 'Nina', email = 'nina@example.com', password = GOOD, again }: { name?: string; email?: string; password?: string; again?: string } = {}) {
  again ??= password;
  if (name) await userEvent.type(field('Name'), name);
  if (email) await userEvent.type(field('Email'), email);
  if (password) await userEvent.type(field('Password'), password);
  if (again) await userEvent.type(field('Confirm Password'), again);
}

/** Every registration that reaches the API */
function recordRegistrations() {
  const bodies: unknown[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && request.url.endsWith('/api/auth/register')) {
      void request.clone().json().then((body) => bodies.push(body));
    }
  });
  return bodies;
}

/** Each rule with the mark in front of it, which is not a color alone */
const rules = () =>
  within(screen.getByRole('list', { name: 'Password rules' }))
    .getAllByRole('listitem')
    .map((item) => {
      const mark = ['Met', 'Not met'].find((name) => within(item).queryByRole('img', { name }));
      return `${mark ?? 'No mark'}: ${item.textContent}`;
    });

describe('signing up (SPEC 3, 4.6)', () => {
  it('can be reached from Login, and leads back to it', async () => {
    const { currentPath } = renderApp('/login');
    await loginButton();
    await userEvent.click(screen.getByRole('link', { name: 'Sign up' }));
    await screen.findByRole('heading', { name: 'Create your account', level: 1 });
    expect(currentPath()).toBe('/signup');
    await userEvent.click(screen.getByRole('link', { name: 'Log in' }));
    expect(await loginButton()).toBeInTheDocument();
    expect(currentPath()).toBe('/login');
  });

  it('sends someone who is logged in to the dashboard', async () => {
    signInAs(ids.dan);
    const { currentPath } = renderApp('/signup');
    await logoutButton();
    await expectDashboard(currentPath);
  });

  it('sends only the name, the email and the password, then waits for approval without logging in', async () => {
    const bodies = recordRegistrations();
    const { currentPath } = await open();
    await fill();
    await userEvent.click(signUpButton());
    expect(await screen.findByRole('heading', { name: 'Waiting for approval', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('A recruiter needs to approve your account before you can log in.')).toBeInTheDocument();
    expect(bodies).toEqual([{ name: 'Nina', email: 'nina@example.com', password: GOOD } satisfies RegisterInput]);
    expect(currentPath()).toBe('/signup');
    // Read out at once, also with a screen reader
    expect(screen.getByRole('heading', { name: 'Waiting for approval', level: 1 })).toHaveFocus();
    expect(db.users.find((user) => user.email === 'nina@example.com')?.status).toBe('PENDING');
    expect(db.sessionUserId).toBeNull();
    await userEvent.click(screen.getByRole('link', { name: 'Back to Login' }));
    expect(await loginButton()).toBeInTheDocument();
    expect(currentPath()).toBe('/login');
  });

  it('does not keep the password in memory after it was sent', async () => {
    const { queryClient } = await open();
    await fill();
    await userEvent.click(signUpButton());
    await screen.findByRole('heading', { name: 'Waiting for approval', level: 1 });
    const holdsPassword = () => queryClient.getMutationCache().getAll().some((mutation) => JSON.stringify(mutation.state.variables ?? null).includes(GOOD));
    await waitFor(() => expect(holdsPassword()).toBe(false));
  });

  it('asks for every field before sending anything', async () => {
    const bodies = recordRegistrations();
    await open();
    await userEvent.click(signUpButton());
    expect(await screen.findByText('Enter your name')).toBeInTheDocument();
    expect(errorOf(field('Email'))).toBe('Enter your email');
    expect(errorOf(field('Password'))).toBe('Enter a password');
    expect(errorOf(field('Confirm Password'))).toBe('Enter the password again');
    expect(bodies).toEqual([]);
    // Where the first problem is, also with a screen reader or a small screen
    await waitFor(() => expect(field('Name')).toHaveFocus());
  });

  it.each([
    ['an address that is not valid', 'not-an-email', 'Enter a valid email address'],
    ['only spaces', '   ', 'Enter your email'],
    // The API refuses these too, with words of its own
    ['an address with a character the API does not accept', 'nina!@example.com', 'Enter a valid email address'],
    ['an address without a top level domain', 'nina@example', 'Enter a valid email address'],
  ])('does not send %s as the email', async (_, email, text) => {
    const bodies = recordRegistrations();
    await open();
    await fill({ email });
    await userEvent.click(signUpButton());
    await waitFor(() => expect(errorOf(field('Email'))).toBe(text));
    expect(bodies).toEqual([]);
  });

  it('shows each rule of the password as met or not while typing, in words and not by color alone', async () => {
    await open();
    expect(rules()).toEqual([
      'Not met: 8–16 characters',
      'Not met: One uppercase and one lowercase letter',
      'Not met: One number',
      'Not met: One special character: ! @ # $ % ^ & * _ - . ?',
    ]);
    await userEvent.type(field('Password'), 'Abcdefg1');
    expect(rules()).toEqual([
      'Met: 8–16 characters',
      'Met: One uppercase and one lowercase letter',
      'Met: One number',
      'Not met: One special character: ! @ # $ % ^ & * _ - . ?',
    ]);
    await userEvent.type(field('Password'), '!xxxxxxxx');
    expect(rules()[0]).toBe('Not met: 8–16 characters');
    expect(rules()[3]).toBe('Met: One special character: ! @ # $ % ^ & * _ - . ?');
  });

  it.each([
    ['a space', 'Abc defg1!'],
    ['Thai', 'Abcdefg1!ก'],
  ])('says at once that %s is not allowed in the password', async (_, password) => {
    await open();
    await userEvent.type(field('Password'), password);
    await waitFor(() => expect(errorOf(field('Password'))).toBe('Use only letters, numbers and ! @ # $ % ^ & * _ - . ?'));
    await userEvent.clear(field('Password'));
    await userEvent.type(field('Password'), GOOD);
    await waitFor(() => expect(errorOf(field('Password'))).toBe(''));
  });

  it('asks to meet every rule when the password does not, and sends nothing', async () => {
    const bodies = recordRegistrations();
    await open();
    await fill({ password: 'abcdefgh' });
    // Not while typing: the list tells that already
    expect(errorOf(field('Password'))).toBe('');
    await userEvent.click(signUpButton());
    await waitFor(() => expect(errorOf(field('Password'))).toBe('Meet every rule below'));
    expect(bodies).toEqual([]);
  });

  it('gives one reason at a time under the password', async () => {
    await open();
    await fill({ password: 'abc def', again: '' });
    await userEvent.click(signUpButton());
    // Only the check before sending says this, so that check is done.
    await waitFor(() => expect(errorOf(field('Confirm Password'))).toBe('Enter the password again'));
    expect(errorOf(field('Password'))).toBe('Use only letters, numbers and ! @ # $ % ^ & * _ - . ?');
  });

  it('says when the passwords do not match, and sends nothing', async () => {
    const bodies = recordRegistrations();
    await open();
    await fill({ again: 'Abcdefg1?' });
    await userEvent.click(signUpButton());
    await waitFor(() => expect(errorOf(field('Confirm Password'))).toBe('Passwords do not match'));
    expect(bodies).toEqual([]);
    // Fixed from either field
    await userEvent.clear(field('Password'));
    await userEvent.type(field('Password'), 'Abcdefg1?');
    await waitFor(() => expect(errorOf(field('Confirm Password'))).toBe(''));
  });

  it('does not call the second password wrong while it is still being typed', async () => {
    await open();
    await userEvent.type(field('Password'), GOOD);
    await userEvent.type(field('Confirm Password'), 'Abc');
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(errorOf(field('Confirm Password'))).toBe('');
    // A character that the password does not have there: wrong at once
    await userEvent.type(field('Confirm Password'), 'x');
    await waitFor(() => expect(errorOf(field('Confirm Password'))).toBe('Passwords do not match'));
    // Not finished when the user moves on: wrong too
    await userEvent.clear(field('Confirm Password'));
    await userEvent.type(field('Confirm Password'), 'Abc');
    await waitFor(() => expect(errorOf(field('Confirm Password'))).toBe(''));
    await userEvent.tab();
    await waitFor(() => expect(errorOf(field('Confirm Password'))).toBe('Passwords do not match'));
  });

  it('accepts passwords that are pasted, as from a password manager', async () => {
    const bodies = recordRegistrations();
    await open();
    await fill({ password: '', again: '' });
    await userEvent.click(field('Password'));
    await userEvent.paste(GOOD);
    await userEvent.click(field('Confirm Password'));
    await userEvent.paste(GOOD);
    await userEvent.click(signUpButton());
    await screen.findByRole('heading', { name: 'Waiting for approval', level: 1 });
    expect(bodies).toHaveLength(1);
  });

  it('shows and hides each password', async () => {
    await open();
    for (const [label, button] of [['Password', 'password'], ['Confirm Password', 'confirm password']] as const) {
      expect(field(label)).toHaveAttribute('type', 'password');
      await userEvent.click(screen.getByRole('button', { name: `Show ${button}` }));
      expect(field(label)).toHaveAttribute('type', 'text');
      await userEvent.click(screen.getByRole('button', { name: `Hide ${button}` }));
      expect(field(label)).toHaveAttribute('type', 'password');
    }
  });

  it('says under the email that it already has an account, and keeps what was typed', async () => {
    await open();
    await fill({ email: 'dan@example.com' });
    await userEvent.click(signUpButton());
    await waitFor(() => expect(errorOf(field('Email'))).toBe('This email already has an account.'));
    expect(field('Email')).toHaveFocus();
    expect(field('Name')).toHaveValue('Nina');
    expect(field('Password')).toHaveValue(GOOD);
    expect(field('Confirm Password')).toHaveValue(GOOD);
  });

  it('is named "Sign Up" again once a sign up is refused, without the icon of the wait (SPEC 4, every page; WCAG 2.5.3)', async () => {
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    server.use(http.post('/api/auth/register', async () => { await gate; return undefined; }));
    await open();
    await fill({ email: 'dan@example.com' });
    await userEvent.click(signUpButton());
    // The answer comes right after the button has started to show that it waits.
    expect(await within(signUpButton()).findByRole('img', { name: 'loading' })).toBeInTheDocument();
    answer();
    await waitFor(() => expect(errorOf(field('Email'))).toBe('This email already has an account.'));
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeEnabled();
  });

  it('says under the password that it is too easy to guess', async () => {
    await open();
    await fill({ password: 'Password1!' });
    await userEvent.click(signUpButton());
    await waitFor(() => expect(errorOf(field('Password'))).toBe('This password is too easy to guess'));
    expect(field('Password')).toHaveFocus();
    expect(screen.queryByRole('heading', { name: 'Waiting for approval' })).not.toBeInTheDocument();
  });

  it.each([
    ['too many attempts', () => HttpResponse.json({ error: { code: 'RATE_LIMITED', message: 'x' } }, { status: 429 }), 'Too many attempts. Please try again in a minute.'],
    ['no answer', () => HttpResponse.error(), "We couldn't reach the server. Please try again."],
  ])('explains %s above the button, and keeps what was typed', async (_, answer, text) => {
    server.use(http.post('/api/auth/register', answer));
    await open();
    await fill();
    await userEvent.click(signUpButton());
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(field('Email')).toHaveValue('nina@example.com');
    expect(field('Password')).toHaveValue(GOOD);
  });

  it('is sent once however often it is pressed', async () => {
    let calls = 0;
    let finish = () => {};
    const gate = new Promise<void>((resolve) => { finish = resolve; });
    server.use(http.post('/api/auth/register', async () => { calls += 1; await gate; return HttpResponse.error(); }));
    await open();
    await fill();
    await userEvent.dblClick(signUpButton());
    await userEvent.type(field('Confirm Password'), '{Enter}');
    finish();
    await screen.findByRole('alert');
    expect(calls).toBe(1);
  });

  it('says that the server is waking up when the answer is slow (SPEC 10)', async () => {
    server.use(http.post('/api/auth/register', () => new Promise<never>(() => {})));
    await open();
    await fill();
    await userEvent.click(signUpButton());
    expect(await screen.findByText(WAKING_MESSAGE)).toBeInTheDocument();
  });

  it('asks to try again when a sleeping server refuses it, as it is not sent again by itself (SPEC 10)', async () => {
    server.use(http.post('/api/auth/register', () => new HttpResponse(null, { status: 503 })));
    await open();
    await fill();
    await userEvent.click(signUpButton());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("We couldn't reach the server. Please try again.");
    // The icon of an error, as it is for any other server that cannot be reached
    expect(within(alert).getByRole('img', { name: 'close-circle' })).toBeInTheDocument();
    expect(screen.queryByText(WAKING_MESSAGE)).not.toBeInTheDocument();
    expect(field('Email')).toHaveValue('nina@example.com');
  });

  it('asks before leaving with something typed, but not after signing up', async () => {
    const { currentPath } = await open();
    await userEvent.type(field('Name'), 'Nina');
    await userEvent.click(screen.getByRole('link', { name: 'Log in' }));
    const ask = within(await screen.findByRole('dialog', { name: 'Leave without saving?' }));
    await userEvent.click(ask.getByRole('button', { name: 'Stay' }));
    expect(currentPath()).toBe('/signup');
    expect(field('Name')).toHaveValue('Nina');
    await fill({ name: '' });
    await userEvent.click(signUpButton());
    await screen.findByRole('heading', { name: 'Waiting for approval', level: 1 });
    await userEvent.click(screen.getByRole('link', { name: 'Back to Login' }));
    expect(await loginButton()).toBeInTheDocument();
  });

  it('does not ask before leaving when everything typed was deleted again', async () => {
    const { currentPath } = await open();
    await userEvent.type(field('Name'), 'Nina');
    await userEvent.clear(field('Name'));
    await userEvent.click(screen.getByRole('link', { name: 'Log in' }));
    expect(await loginButton()).toBeInTheDocument();
    expect(currentPath()).toBe('/login');
  });

  it('says that something is wrong when the API names no field of the form', async () => {
    server.use(http.post('/api/auth/register', () =>
      HttpResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'x', details: [{ field: 'other', message: 'raw text' }] } }, { status: 400 })));
    await open();
    await fill();
    await userEvent.click(signUpButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('Please check the form.');
    expect(screen.queryByText('raw text')).not.toBeInTheDocument();
  });

  it('shows the form again, empty, when the page is opened again', async () => {
    const { router } = await open();
    await fill();
    await userEvent.click(signUpButton());
    await screen.findByRole('heading', { name: 'Waiting for approval', level: 1 });
    await act(() => router.navigate('/login'));
    await loginButton();
    await act(() => router.navigate('/signup'));
    await screen.findByRole('heading', { name: 'Create your account', level: 1 });
    expect(field('Name')).toHaveValue('');
    expect(field('Password')).toHaveValue('');
  });
});
