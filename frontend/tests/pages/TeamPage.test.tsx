import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { focusManager } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserUpdateInput } from '../../src/api/types';
import { db, ids, signInAs } from '../../src/mocks/db';
import { expectDashboard, logoutButton } from '../auth-steps';
import { dialog, noDialog } from '../candidate-steps';
import { renderApp, setupMockApi } from '../render-app';
import { stubDevice } from '../system-theme';

const WAKING = 'Waking up the server, this can take about a minute';
const server = setupMockApi();
afterEach(() => focusManager.setFocused(undefined));

const userOf = (id: string) => {
  const found = db.users.find((user) => user.id === id);
  if (!found) throw new Error(`No user ${id}`);
  return found;
};

/** Every change of an account that reaches the API */
function recordChanges() {
  const changes: { id: string; body: UserUpdateInput }[] = [];
  server.events.on('request:start', ({ request }) => {
    const [, id] = /\/api\/users\/([^/]+)$/.exec(new URL(request.url).pathname) ?? [];
    if (request.method === 'PATCH' && id) {
      void request.clone().json().then((body: UserUpdateInput) => changes.push({ id, body }));
    }
  });
  return changes;
}

const waiting = () => screen.getByRole('region', { name: /^Waiting for approval/ });
const members = () => screen.getByRole('region', { name: 'Members' });
const rowIn = (list: HTMLElement, name: string) => within(within(list).getByRole('listitem', { name }));
const namesIn = (list: HTMLElement) => within(list).queryAllByRole('listitem').map((item) => item.getAttribute('aria-label') ?? '');
/** The role that a select shows: the chosen option keeps its title in the field. */
const shownRole = (row: ReturnType<typeof rowIn>) => ['Recruiter', 'Interviewer'].filter((role) => row.queryByTitle(role));
const teamLink = () => within(screen.getByRole('banner')).getByRole('link', { name: /^Team/ });

async function openRoles(row: ReturnType<typeof rowIn>, role: 'Recruiter' | 'Interviewer') {
  await userEvent.click(row.getByRole('combobox', { name: /^Role of / }));
  const [last] = (await screen.findAllByRole('option', { name: role })).slice(-1);
  if (!last) throw new Error(`No option ${role}`);
  return last;
}

async function chooseRole(row: ReturnType<typeof rowIn>, role: 'Recruiter' | 'Interviewer') {
  await userEvent.click(await openRoles(row, role));
}

async function openTeam() {
  const app = renderApp('/team');
  await screen.findByRole('heading', { name: 'Team', level: 1 });
  await screen.findByRole('region', { name: 'Members' });
  return app;
}

describe('Team (SPEC 3, 4.7)', () => {
  beforeEach(() => {
    signInAs(ids.recruiter);
    // Late in the evening in UTC is the next morning in Bangkok
    userOf(ids.nok).createdAt = '2026-12-15T18:30:00.000Z';
  });

  describe('for an interviewer', () => {
    beforeEach(() => signInAs(ids.dan));

    it('has no Team menu', async () => {
      renderApp();
      await logoutButton();
      expect(within(screen.getByRole('banner')).queryByRole('link', { name: /^Team/ })).not.toBeInTheDocument();
    });

    it('sends an interviewer who opens it to the dashboard', async () => {
      const { currentPath } = renderApp('/team');
      await expectDashboard(currentPath);
    });
  });

  it('opens from the menu, which counts who is waiting and marks it as the current page', async () => {
    const { currentPath } = renderApp();
    await logoutButton();
    await waitFor(() => expect(teamLink()).toHaveTextContent('Team (1)'));
    expect(teamLink()).toHaveAccessibleName('Team, 1 waiting for approval');
    await userEvent.click(teamLink());
    await screen.findByRole('heading', { name: 'Team', level: 1 });
    expect(currentPath()).toBe('/team');
    expect(teamLink()).toHaveAttribute('aria-current', 'page');
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Meetings' })).not.toHaveAttribute('aria-current');
  });

  it('shows who is waiting with the day they signed up, and the members oldest first', async () => {
    userOf(ids.ploy).status = 'DISABLED';
    await openTeam();
    expect(within(waiting()).getByRole('heading', { name: 'Waiting for approval (1)', level: 2 })).toBeInTheDocument();
    expect(namesIn(waiting())).toEqual(['Nok']);
    expect(rowIn(waiting(), 'Nok').getByText('nok@example.com · Signed up Dec 16, 2026')).toBeInTheDocument();
    expect(rowIn(waiting(), 'Nok').getByRole('combobox', { name: 'Role of Nok' })).toBeInTheDocument();
    expect(shownRole(rowIn(waiting(), 'Nok'))).toEqual(['Interviewer']);
    expect(within(members()).getByRole('heading', { name: 'Members', level: 2 })).toBeInTheDocument();
    expect(namesIn(members())).toEqual(['Demo Recruiter (you)', 'Dan', 'Mia', 'Ploy']);
    expect(rowIn(members(), 'Dan').getByRole('button', { name: 'Disable Dan' })).toBeInTheDocument();
    expect(rowIn(members(), 'Dan').queryByText('Disabled')).not.toBeInTheDocument();
    expect(rowIn(members(), 'Ploy').getByText('Disabled')).toBeInTheDocument();
    expect(rowIn(members(), 'Ploy').getByRole('button', { name: 'Enable Ploy' })).toBeInTheDocument();
  });

  it('names the person on every control, so that a screen reader can tell them apart', async () => {
    userOf(ids.ploy).status = 'DISABLED';
    await openTeam();
    for (const name of ['Approve Nok', 'Reject Nok', 'Disable Dan', 'Disable Mia', 'Enable Ploy']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
    for (const name of ['Role of Nok', 'Role of Dan', 'Role of Mia', 'Role of Ploy']) {
      expect(screen.getByRole('combobox', { name })).toBeInTheDocument();
    }
  });

  it('R11: lets nobody change their own account', async () => {
    await openTeam();
    const own = rowIn(members(), 'Demo Recruiter (you)');
    expect(own.getByText('Recruiter')).toBeInTheDocument();
    expect(own.queryByRole('combobox')).not.toBeInTheDocument();
    expect(own.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says when nobody is waiting, and the menu shows no count', async () => {
    userOf(ids.nok).status = 'ACTIVE';
    await openTeam();
    expect(within(waiting()).getByRole('heading', { name: 'Waiting for approval (0)', level: 2 })).toBeInTheDocument();
    expect(within(waiting()).getByText('No one is waiting for approval')).toBeInTheDocument();
    await waitFor(() => expect(teamLink()).toHaveAccessibleName('Team'));
    expect(teamLink()).toHaveTextContent(/^Team$/);
  });

  describe('approving', () => {
    it('makes the account an interviewer unless another role is chosen', async () => {
      const changes = recordChanges();
      await openTeam();
      await userEvent.click(rowIn(waiting(), 'Nok').getByRole('button', { name: 'Approve Nok' }));
      expect(await screen.findByText('Account approved')).toBeInTheDocument();
      expect(changes).toEqual([{ id: ids.nok, body: { status: 'ACTIVE', role: 'INTERVIEWER' } }]);
      await waitFor(() => expect(namesIn(members())).toContain('Nok'));
      expect(namesIn(waiting())).toEqual([]);
      expect(within(waiting()).getByText('No one is waiting for approval')).toBeInTheDocument();
      await waitFor(() => expect(teamLink()).toHaveTextContent(/^Team$/));
    });

    it('keeps the keyboard on the account, which has moved to the members', async () => {
      await openTeam();
      rowIn(waiting(), 'Nok').getByRole('button', { name: 'Approve Nok' }).focus();
      await userEvent.keyboard('{Enter}');
      await screen.findByText('Account approved');
      await waitFor(() => expect(within(members()).getByRole('listitem', { name: 'Nok' })).toHaveFocus());
    });

    it('sends the chosen role with the approval, and nothing before', async () => {
      const changes = recordChanges();
      await openTeam();
      await chooseRole(rowIn(waiting(), 'Nok'), 'Recruiter');
      expect(changes).toEqual([]);
      await userEvent.click(rowIn(waiting(), 'Nok').getByRole('button', { name: 'Approve Nok' }));
      await screen.findByText('Account approved');
      expect(changes).toEqual([{ id: ids.nok, body: { status: 'ACTIVE', role: 'RECRUITER' } }]);
      expect(userOf(ids.nok)).toMatchObject({ status: 'ACTIVE', role: 'RECRUITER' });
    });

    it('can be tried again after a failure, with the role kept, and is sent once however often it is pressed', async () => {
      let calls = 0;
      let finish = () => {};
      const gate = new Promise<void>((resolve) => { finish = resolve; });
      server.use(http.patch('/api/users/:id', async () => { calls += 1; await gate; return HttpResponse.error(); }, { once: true }));
      await openTeam();
      await chooseRole(rowIn(waiting(), 'Nok'), 'Recruiter');
      await userEvent.dblClick(rowIn(waiting(), 'Nok').getByRole('button', { name: 'Approve Nok' }));
      expect(rowIn(waiting(), 'Nok').getByRole('button', { name: 'Reject Nok' })).toBeDisabled();
      finish();
      expect(await rowIn(waiting(), 'Nok').findByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
      expect(calls).toBe(1);
      expect(shownRole(rowIn(waiting(), 'Nok'))).toEqual(['Recruiter']);
      await userEvent.click(rowIn(waiting(), 'Nok').getByRole('button', { name: 'Approve Nok' }));
      await screen.findByText('Account approved');
      expect(userOf(ids.nok).role).toBe('RECRUITER');
    });
  });

  describe('rejecting', () => {
    it('asks first, and keeps the request when the user changes their mind', async () => {
      const changes = recordChanges();
      await openTeam();
      await userEvent.click(rowIn(waiting(), 'Nok').getByRole('button', { name: 'Reject Nok' }));
      const ask = await dialog('Reject this request?');
      expect(ask.getByText("They won't be able to log in. You can enable the account later.")).toBeInTheDocument();
      await userEvent.click(ask.getByRole('button', { name: 'Keep Request' }));
      await noDialog();
      expect(changes).toEqual([]);
      expect(namesIn(waiting())).toEqual(['Nok']);
    });

    it('disables the account, which then is a member that can be enabled later', async () => {
      const changes = recordChanges();
      await openTeam();
      await userEvent.click(rowIn(waiting(), 'Nok').getByRole('button', { name: 'Reject Nok' }));
      await userEvent.click((await dialog('Reject this request?')).getByRole('button', { name: 'Reject' }));
      expect(await screen.findByText('Request rejected')).toBeInTheDocument();
      expect(changes).toEqual([{ id: ids.nok, body: { status: 'DISABLED' } }]);
      await waitFor(() => expect(namesIn(members())).toContain('Nok'));
      expect(rowIn(members(), 'Nok').getByText('Disabled')).toBeInTheDocument();
      expect(rowIn(members(), 'Nok').getByRole('button', { name: 'Enable Nok' })).toBeInTheDocument();
      await noDialog();
      await waitFor(() => expect(within(members()).getByRole('listitem', { name: 'Nok' })).toHaveFocus());
    });
  });

  describe('disabling', () => {
    it('asks first, and keeps the account when the user changes their mind', async () => {
      const changes = recordChanges();
      await openTeam();
      await userEvent.click(rowIn(members(), 'Dan').getByRole('button', { name: 'Disable Dan' }));
      const ask = await dialog('Disable this account?');
      expect(ask.getByText('They will lose access right away. You can enable the account later.')).toBeInTheDocument();
      await userEvent.click(ask.getByRole('button', { name: 'Keep Account' }));
      await noDialog();
      expect(changes).toEqual([]);
      expect(userOf(ids.dan).status).toBe('ACTIVE');
    });

    it('disables the account, which keeps its place in the list', async () => {
      const changes = recordChanges();
      await openTeam();
      await userEvent.click(rowIn(members(), 'Dan').getByRole('button', { name: 'Disable Dan' }));
      await userEvent.click((await dialog('Disable this account?')).getByRole('button', { name: 'Disable' }));
      expect(await screen.findByText('Account disabled')).toBeInTheDocument();
      expect(changes).toEqual([{ id: ids.dan, body: { status: 'DISABLED' } }]);
      await waitFor(() => expect(rowIn(members(), 'Dan').getByText('Disabled')).toBeInTheDocument());
      expect(namesIn(members())).toEqual(['Demo Recruiter (you)', 'Dan', 'Mia', 'Ploy']);
    });

    it('takes away why an earlier change failed', async () => {
      server.use(http.patch('/api/users/:id', () => HttpResponse.error(), { once: true }));
      await openTeam();
      await chooseRole(rowIn(members(), 'Dan'), 'Recruiter');
      await rowIn(members(), 'Dan').findByRole('alert');
      await userEvent.click(rowIn(members(), 'Dan').getByRole('button', { name: 'Disable Dan' }));
      await userEvent.click((await dialog('Disable this account?')).getByRole('button', { name: 'Disable' }));
      await screen.findByText('Account disabled');
      await waitFor(() => expect(rowIn(members(), 'Dan').getByText('Disabled')).toBeInTheDocument());
      expect(rowIn(members(), 'Dan').queryByRole('alert')).not.toBeInTheDocument();
    });

    it('says why it failed inside the dialog', async () => {
      server.use(http.patch('/api/users/:id', () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x' } }, { status: 500 })));
      await openTeam();
      await userEvent.click(rowIn(members(), 'Dan').getByRole('button', { name: 'Disable Dan' }));
      const ask = await dialog('Disable this account?');
      await userEvent.click(ask.getByRole('button', { name: 'Disable' }));
      expect(await ask.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
    });
  });

  it('enables an account without asking', async () => {
    userOf(ids.ploy).status = 'DISABLED';
    const changes = recordChanges();
    await openTeam();
    await userEvent.click(rowIn(members(), 'Ploy').getByRole('button', { name: 'Enable Ploy' }));
    expect(await screen.findByText('Account enabled')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(changes).toEqual([{ id: ids.ploy, body: { status: 'ACTIVE' } }]);
    await waitFor(() => expect(rowIn(members(), 'Ploy').getByRole('button', { name: 'Disable Ploy' })).toBeInTheDocument());
    expect(rowIn(members(), 'Ploy').queryByText('Disabled')).not.toBeInTheDocument();
  });

  describe('changing the role of a member', () => {
    it('saves it at once, without asking', async () => {
      const changes = recordChanges();
      await openTeam();
      await chooseRole(rowIn(members(), 'Dan'), 'Recruiter');
      expect(await screen.findByText('Role changed')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(changes).toEqual([{ id: ids.dan, body: { role: 'RECRUITER' } }]);
      expect(userOf(ids.dan).role).toBe('RECRUITER');
      expect(shownRole(rowIn(members(), 'Dan'))).toEqual(['Recruiter']);
    });

    it('shows the chosen role while it is being saved', async () => {
      let finish = () => {};
      const gate = new Promise<void>((resolve) => { finish = resolve; });
      server.use(http.patch('/api/users/:id', async () => { await gate; return HttpResponse.json({ ...userOf(ids.dan), role: 'RECRUITER' }); }, { once: true }));
      await openTeam();
      await chooseRole(rowIn(members(), 'Dan'), 'Recruiter');
      await waitFor(() => expect(rowIn(members(), 'Dan').getByRole('button', { name: 'Disable Dan' })).toBeDisabled());
      expect(shownRole(rowIn(members(), 'Dan'))).toEqual(['Recruiter']);
      finish();
      expect(await screen.findByText('Role changed')).toBeInTheDocument();
    });

    it('does not take the keyboard to the account later on, after a change that fails at once', async () => {
      server.use(http.patch('/api/users/:id', () => HttpResponse.error(), { once: true }));
      // Opened from the menu, which has loaded the list already
      renderApp();
      await waitFor(() => expect(teamLink()).toHaveTextContent('Team (1)'));
      await userEvent.click(teamLink());
      await screen.findByRole('region', { name: 'Members' });
      await chooseRole(rowIn(members(), 'Dan'), 'Recruiter');
      await rowIn(members(), 'Dan').findByRole('alert');
      act(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      });
      // Someone signs up, and the list is loaded again when the user comes back to the tab.
      db.users.push({ ...userOf(ids.nok), id: 'lek-id', name: 'Lek', email: 'lek@example.com' });
      act(() => focusManager.setFocused(true));
      await waitFor(() => expect(namesIn(waiting())).toContain('Lek'));
      expect(document.body).toHaveFocus();
    });

    it('also for an account that is disabled', async () => {
      userOf(ids.ploy).status = 'DISABLED';
      await openTeam();
      await chooseRole(rowIn(members(), 'Ploy'), 'Recruiter');
      expect(await screen.findByText('Role changed')).toBeInTheDocument();
      expect(userOf(ids.ploy)).toMatchObject({ role: 'RECRUITER', status: 'DISABLED' });
    });

    it('shows the saved role again and says why, when it fails', async () => {
      server.use(http.patch('/api/users/:id', () => HttpResponse.error(), { once: true }));
      await openTeam();
      await chooseRole(rowIn(members(), 'Dan'), 'Recruiter');
      expect(await rowIn(members(), 'Dan').findByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
      expect(shownRole(rowIn(members(), 'Dan'))).toEqual(['Interviewer']);
      expect(userOf(ids.dan).role).toBe('INTERVIEWER');
      expect(screen.queryByText('Role changed')).not.toBeInTheDocument();
    });
  });

  describe('a change that takes long (SPEC 10)', () => {
    const button = (name: string) => () => Promise.resolve(screen.getByRole('button', { name }));

    it.each([
      { change: 'Approve', name: 'Nok', control: button('Approve Nok') },
      { change: 'Enable', name: 'Ploy', control: button('Enable Ploy') },
      { change: 'another role', name: 'Dan', control: () => openRoles(rowIn(members(), 'Dan'), 'Recruiter') },
    ])('explains a wait of more than 5 seconds for $change on the account itself', async ({ name, control }) => {
      userOf(ids.ploy).status = 'DISABLED';
      let finish = () => {};
      const gate = new Promise<void>((resolve) => { finish = resolve; });
      server.use(http.patch('/api/users/:id', async () => {
        await gate;
        return HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'stack trace' } }, { status: 500 });
      }, { once: true }));
      await openTeam();
      const pressed = await control();
      const row = within(screen.getByRole('listitem', { name }));
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
      // There before it says anything, as a screen reader only reads out what changes inside it
      expect(row.getByRole('status')).toBeEmptyDOMElement();
      fireEvent.click(pressed);
      await act(() => vi.advanceTimersByTimeAsync(4_500));
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(1_000));
      expect(row.getByRole('status')).toHaveTextContent(WAKING);
      expect(screen.getAllByText(WAKING)).toHaveLength(1);
      // Over, so there is nothing to wait for any more
      finish();
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(row.getByRole('alert')).toHaveTextContent('Something went wrong. Please try again.');
      expect(row.getByRole('status')).toBeEmptyDOMElement();
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    });

    it.each([
      ['a 503', () => new HttpResponse(null, { status: 503 }), 100],
      ['a connection that drops after more than 5 seconds', () => HttpResponse.error(), 5_500],
    ])('asks to try again after %s, as it is not sent again by itself', async (_, answer, wait) => {
      let calls = 0;
      let finish = () => {};
      const gate = new Promise<void>((resolve) => { finish = resolve; });
      server.use(http.patch('/api/users/:id', async () => { calls += 1; await gate; return answer(); }));
      await openTeam();
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
      fireEvent.click(screen.getByRole('button', { name: 'Approve Nok' }));
      await act(() => vi.advanceTimersByTimeAsync(wait));
      finish();
      await act(() => vi.advanceTimersByTimeAsync(10_000));
      expect(rowIn(waiting(), 'Nok').getByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
      expect(calls).toBe(1);
    });
  });

  it('R11: explains with its own words when the API refuses a change of the own account', async () => {
    server.use(http.patch('/api/users/:id', () =>
      HttpResponse.json({ error: { code: 'CANNOT_CHANGE_SELF', message: 'raw text' } }, { status: 409 })));
    await openTeam();
    await userEvent.click(rowIn(members(), 'Dan').getByRole('button', { name: 'Disable Dan' }));
    const ask = await dialog('Disable this account?');
    await userEvent.click(ask.getByRole('button', { name: 'Disable' }));
    expect(await ask.findByText('You cannot change your own account.')).toBeInTheDocument();
    expect(screen.queryByText('raw text')).not.toBeInTheDocument();
  });

  describe('the states of the page', () => {
    it('shows that it is loading, then the lists', async () => {
      let finish = () => {};
      const gate = new Promise<void>((resolve) => { finish = resolve; });
      server.use(http.get('/api/users', async () => { await gate; return HttpResponse.json({ data: db.users }); }));
      renderApp('/team');
      expect(await screen.findByRole('region', { name: 'Loading' })).toBeInTheDocument();
      finish();
      expect(await screen.findByRole('region', { name: 'Members' })).toBeInTheDocument();
    });

    it('says when the list cannot be loaded, and loads it again on request', async () => {
      server.use(http.get('/api/users', () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x' } }, { status: 500 }), { once: true }));
      renderApp('/team');
      expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(await screen.findByRole('region', { name: 'Members' })).toBeInTheDocument();
    });
  });

  describe('loading the open list again', () => {
    const LOAD_FAILED = "Couldn't load the team";
    const serverError = () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'stack trace' } }, { status: 500 });
    const everyone = ['Demo Recruiter (you)', 'Dan', 'Mia', 'Ploy'];
    const comeBack = () => act(() => focusManager.setFocused(true));
    /** The message about the list: in the page, unlike "Role changed", and not in the row of an account */
    const listAlert = () => within(screen.getByRole('main')).queryAllByRole('alert').find((alert) => !alert.closest('li'));
    const findListAlert = () =>
      waitFor(() => {
        const alert = listAlert();
        if (!alert) throw new Error('No message about the list');
        return alert;
      });

    it('explains a wait of more than 5 seconds, with the list still in view (SPEC 10)', async () => {
      await openTeam();
      let finish = () => {};
      const gate = new Promise<void>((resolve) => { finish = resolve; });
      server.use(http.get('/api/users', async () => { await gate; return HttpResponse.json({ data: db.users }); }));
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
      // Changes are only read out inside a region that was already there.
      const regions = screen.getAllByRole('status');
      comeBack();
      await act(() => vi.advanceTimersByTimeAsync(4_500));
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(1_000));
      const region = screen.getByText(WAKING).closest('[role="status"]');
      expect(regions).toContain(region);
      expect(region?.closest('li')).toBeNull();
      expect(namesIn(members())).toEqual(everyone);
      finish();
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
      expect(namesIn(members())).toEqual(everyone);
    });

    it('explains the wait while a sleeping server is asked again by itself (SPEC 10)', async () => {
      await openTeam();
      server.use(http.get('/api/users', () => new HttpResponse(null, { status: 503 })));
      comeBack();
      expect(await screen.findByText(WAKING)).toBeInTheDocument();
      expect(listAlert()).toBeUndefined();
      expect(namesIn(members())).toEqual(everyone);
    });

    it('says that the server cannot be reached once it has stopped asking', async () => {
      await openTeam();
      server.use(http.get('/api/users', () => new HttpResponse(null, { status: 503 })));
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-16T03:00:00Z') });
      comeBack();
      for (let wait = 0; wait < 120 && !listAlert(); wait += 1) await act(() => vi.advanceTimersByTimeAsync(1_000));
      expect(listAlert()).toHaveTextContent(LOAD_FAILED);
      expect(listAlert()).toHaveTextContent("We couldn't reach the server. Please try again.");
      expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
      expect(namesIn(members())).toEqual(everyone);
    });

    it('says when it failed and keeps the list, until it is loaded on request', async () => {
      await openTeam();
      server.use(http.get('/api/users', serverError, { once: true }));
      comeBack();
      const alert = await findListAlert();
      expect(alert).toHaveTextContent(LOAD_FAILED);
      expect(alert).toHaveTextContent('Something went wrong. Please try again.');
      expect(alert).not.toHaveTextContent('stack trace');
      expect(namesIn(waiting())).toEqual(['Nok']);
      expect(namesIn(members())).toEqual(everyone);
      db.users.push({ ...userOf(ids.nok), id: 'lek-id', name: 'Lek', email: 'lek@example.com' });
      await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
      await waitFor(() => expect(namesIn(waiting())).toContain('Lek'));
      expect(listAlert()).toBeUndefined();
    });

    it('tells a saved change from a list that could not be loaded after it', async () => {
      await openTeam();
      server.use(http.get('/api/users', serverError, { once: true }));
      await chooseRole(rowIn(members(), 'Dan'), 'Recruiter');
      expect(await screen.findByText('Role changed')).toBeInTheDocument();
      expect(await findListAlert()).toHaveTextContent(LOAD_FAILED);
      expect(rowIn(members(), 'Dan').queryByRole('alert')).not.toBeInTheDocument();
      expect(shownRole(rowIn(members(), 'Dan'))).toEqual(['Recruiter']);
    });

    it('keeps why a change failed on its account, apart from the message about the list', async () => {
      await openTeam();
      server.use(
        http.patch('/api/users/:id', () => HttpResponse.error(), { once: true }),
        http.get('/api/users', serverError, { once: true }),
      );
      await chooseRole(rowIn(members(), 'Dan'), 'Recruiter');
      const alert = await findListAlert();
      expect(alert).toHaveTextContent(LOAD_FAILED);
      const why = rowIn(members(), 'Dan').getByRole('alert');
      expect(why).toHaveTextContent("We couldn't reach the server. Please try again.");
      expect(why).not.toHaveTextContent(LOAD_FAILED);
      // Loads the list, and does not send the change again
      const changes = recordChanges();
      await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
      await waitFor(() => expect(listAlert()).toBeUndefined());
      expect(changes).toEqual([]);
      expect(rowIn(members(), 'Dan').getByRole('alert')).toBe(why);
      expect(shownRole(rowIn(members(), 'Dan'))).toEqual(['Interviewer']);
    });
  });

  describe('the count in the menu', () => {
    const signUp = (name: string) => db.users.push({ ...userOf(ids.nok), id: `${name}-id`, name, email: `${name}@example.com` });

    it('is up to date after the user goes to another page', async () => {
      const { router } = renderApp();
      await waitFor(() => expect(teamLink()).toHaveTextContent('Team (1)'));
      signUp('Lek');
      await act(() => router.navigate('/candidates/123'));
      await waitFor(() => expect(teamLink()).toHaveTextContent('Team (2)'));
    });

    it('is up to date when the user comes back to the browser tab', async () => {
      renderApp();
      await waitFor(() => expect(teamLink()).toHaveTextContent('Team (1)'));
      signUp('Lek');
      act(() => focusManager.setFocused(true));
      await waitFor(() => expect(teamLink()).toHaveTextContent('Team (2)'));
    });

    it('is not asked for again and again while nothing happens', async () => {
      let asked = 0;
      server.events.on('request:start', ({ request }) => {
        if (request.method === 'GET' && new URL(request.url).pathname === '/api/users') asked += 1;
      });
      const { queryClient } = renderApp();
      await waitFor(() => expect(teamLink()).toHaveTextContent('Team (1)'));
      const before = asked;
      await act(() => new Promise((resolve) => setTimeout(resolve, 1500)));
      expect(asked).toBe(before);
      // Nor after a longer while: nothing asks on a timer
      const watchers = queryClient.getQueryCache().find({ queryKey: ['users'] })?.observers ?? [];
      expect(watchers.length).toBeGreaterThan(0);
      expect(watchers.map((watcher) => watcher.options.refetchInterval ?? false)).toEqual(watchers.map(() => false));
    });

    it('is in the mobile menu too', async () => {
      stubDevice({ mobile: true });
      renderApp();
      await userEvent.click(await screen.findByRole('button', { name: 'Open menu' }));
      const menu = within(await screen.findByRole('dialog', { name: 'Menu' }));
      await waitFor(() => expect(menu.getByRole('link', { name: /^Team/ })).toHaveTextContent('Team (1)'));
      await userEvent.click(menu.getByRole('link', { name: /^Team/ }));
      expect(await screen.findByRole('heading', { name: 'Team', level: 1 })).toBeInTheDocument();
    });
  });
});
