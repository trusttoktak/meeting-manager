import { act, isInaccessible, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { ids, signInAs } from '../../src/mocks/db';
import { expectDashboard, loginButton, logoutButton } from '../auth-steps';
import { renderApp, setupMockApi } from '../render-app';
import { stubDevice } from '../system-theme';

const server = setupMockApi();

describe('menu (SPEC 4.8)', () => {
  it('shows everything in the bar from 768px', async () => {
    signInAs(ids.dan);
    renderApp();
    await logoutButton();
    const bar = within(screen.getByRole('banner'));
    expect(bar.getByText('Dan')).toBeInTheDocument();
    expect(bar.getByRole('link', { name: 'Meetings' })).toHaveAttribute('href', '/');
    expect(bar.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Open menu' })).not.toBeInTheDocument();
  });

  it('marks Meetings as the current page only where that is true', async () => {
    signInAs(ids.dan);
    const { router } = renderApp();
    const link = await screen.findByRole('link', { name: 'Meetings' });
    expect(link).toHaveAttribute('aria-current', 'page');
    await act(() => router.navigate('/no/such/page'));
    expect(screen.getByRole('link', { name: 'Meetings' })).not.toHaveAttribute('aria-current');
  });

  it('puts the user, the theme switch and Logout in the menu on mobile', async () => {
    stubDevice({ mobile: true });
    signInAs(ids.dan);
    renderApp();
    const open = await screen.findByRole('button', { name: 'Open menu' });
    expect(screen.queryByRole('button', { name: 'Logout' })).not.toBeInTheDocument();
    await userEvent.click(open);
    const menu = within(await screen.findByRole('dialog', { name: 'Menu' }));
    expect(menu.getByText('Dan')).toBeInTheDocument();
    expect(menu.getByText('dan@example.com')).toBeInTheDocument();
    expect(menu.getByRole('link', { name: 'Meetings' })).toBeInTheDocument();
    await userEvent.click(menu.getByRole('button', { name: 'Dark theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    await userEvent.click(menu.getByRole('button', { name: 'Logout' }));
    await loginButton();
  });

  describe('the name of the app', () => {
    const APP_NAME = 'Candidate Meeting Scheduler';
    // How ScreenReaderText keeps a text from the eye
    const hidden = { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden' };

    it.each([768, 991])('is left to the logo at %ipx, and still read by a screen reader (SPEC 4.8)', async (width) => {
      stubDevice({ width });
      signInAs(ids.recruiter);
      renderApp();
      await logoutButton();
      const bar = within(screen.getByRole('banner'));
      const name = bar.getByText(APP_NAME);
      expect(name).toHaveStyle(hidden);
      expect(isInaccessible(name)).toBe(false);
      // The rest of the bar stays
      expect(bar.getByRole('link', { name: 'Meetings' })).toBeInTheDocument();
      expect(bar.getByRole('link', { name: /^Team/ })).toBeInTheDocument();
      expect(bar.getByRole('link', { name: 'My Calendar' })).toBeInTheDocument();
      expect(bar.getByText('Demo Recruiter')).toBeInTheDocument();
      expect(bar.queryByRole('button', { name: 'Open menu' })).not.toBeInTheDocument();
    });

    it.each([767, 992])('is written beside the logo at %ipx (SPEC 4.8)', async (width) => {
      stubDevice({ width });
      signInAs(ids.recruiter);
      const { currentPath } = renderApp();
      await expectDashboard(currentPath);
      const name = within(screen.getByRole('banner')).getByText(APP_NAME);
      expect(name).not.toHaveStyle({ position: 'absolute' });
      expect(isInaccessible(name)).toBe(false);
    });
  });

  it('closes the mobile menu with Escape and after following a link', async () => {
    stubDevice({ mobile: true });
    signInAs(ids.dan);
    const { currentPath } = renderApp('/nope');
    const open = await screen.findByRole('button', { name: 'Open menu' });
    await userEvent.click(open);
    await screen.findByRole('dialog', { name: 'Menu' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument());
    await userEvent.click(open);
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'Meetings' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument());
    await expectDashboard(currentPath);
  });
});

describe('the Logout button', () => {
  it('sends one logout when the button is pressed twice', async () => {
    signInAs(ids.recruiter);
    let calls = 0;
    server.use(http.post('/api/auth/logout', () => { calls += 1; return new Promise<never>(() => {}); }));
    renderApp();
    const button = await logoutButton();
    await userEvent.click(button);
    await userEvent.click(button);
    expect(calls).toBe(1);
  });

  it('stays logged in and says so when logout fails', async () => {
    signInAs(ids.recruiter);
    server.use(http.post('/api/auth/logout', () => HttpResponse.error()));
    renderApp();
    await userEvent.click(await logoutButton());
    expect(await screen.findByText('You are still logged in')).toBeInTheDocument();
    expect(screen.getByText("We couldn't reach the server. Please try again.")).toBeInTheDocument();
    expect(await logoutButton()).toBeEnabled();
  });

  it('does not claim that the user is still logged in when that cannot be checked', async () => {
    signInAs(ids.recruiter);
    renderApp();
    await logoutButton();
    server.use(
      http.post('/api/auth/logout', () => HttpResponse.error()),
      http.get('/api/auth/me', () => HttpResponse.error()),
    );
    await userEvent.click(await logoutButton());
    expect(await screen.findByText('You may still be logged in')).toBeInTheDocument();
    expect(screen.queryByText('You are still logged in')).not.toBeInTheDocument();
    expect(screen.getByText("We couldn't reach the server. Please try again.")).toBeInTheDocument();
    expect(await logoutButton()).toBeEnabled();
  });

  it('says that logout failed when the mobile menu was closed in the meantime', async () => {
    stubDevice({ mobile: true });
    signInAs(ids.recruiter);
    let fail = () => {};
    const gate = new Promise<void>((resolve) => { fail = resolve; });
    server.use(http.post('/api/auth/logout', async () => { await gate; return HttpResponse.error(); }));
    renderApp();
    const toggle = await screen.findByRole('button', { name: 'Open menu' });
    await userEvent.click(toggle);
    await userEvent.click(await logoutButton());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument());
    fail();
    expect(await screen.findByRole('alert')).toHaveTextContent('You are still logged in');
    // In the menu while that is open, and never twice
    await userEvent.click(toggle);
    const menu = within(await screen.findByRole('dialog', { name: 'Menu' }));
    expect(menu.getByRole('alert')).toHaveTextContent('You are still logged in');
    expect(screen.getAllByText('You are still logged in')).toHaveLength(1);
  });
});
