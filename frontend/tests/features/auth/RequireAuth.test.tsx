import { focusManager, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { createQueryClient } from '../../../src/api/queryClient';
import { RequireAuth } from '../../../src/features/auth/RequireAuth';
import { ids, signInAs } from '../../../src/mocks/db';
import { ThemeProvider } from '../../../src/theme/ThemeProvider';
import { expectDashboard, logIn, loginButton, logoutButton, PAGE } from '../../auth-steps';
import { renderApp, setupMockApi } from '../../render-app';

setupMockApi();
afterEach(() => focusManager.setFocused(undefined));

describe('a page that needs a login (SPEC 3)', () => {
  it('asks a visitor to log in, then opens the dashboard', async () => {
    const { currentPath } = renderApp(PAGE);
    await loginButton();
    expect(screen.queryByText('Your session has expired')).not.toBeInTheDocument();
    await logIn();
    await logoutButton();
    await expectDashboard(currentPath);
  });

  it('stays on the page when a logged-in user opens or refreshes it', async () => {
    signInAs(ids.recruiter);
    const { currentPath } = renderApp(PAGE);
    await logoutButton();
    expect(currentPath()).toBe(PAGE);
  });

  it('starts again for another user, without what the previous one loaded or typed', async () => {
    let answer = 'data of the recruiter';
    function Page() {
      const { data } = useQuery({ queryKey: ['private'], queryFn: () => answer, staleTime: Infinity });
      return <><p>{data}</p><input aria-label="Note" /></>;
    }
    const router = createMemoryRouter([{ element: <RequireAuth />, children: [{ path: '/', element: <Page /> }] }]);
    signInAs(ids.recruiter);
    render(
      <ThemeProvider>
        <QueryClientProvider client={createQueryClient()}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </ThemeProvider>,
    );
    await screen.findByText('data of the recruiter');
    await userEvent.type(screen.getByLabelText('Note'), 'typed by the recruiter');

    answer = 'data of Dan';
    signInAs(ids.dan);
    act(() => focusManager.setFocused(true));
    expect(await screen.findByText('data of Dan')).toBeInTheDocument();
    expect(screen.queryByText('data of the recruiter')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Note')).toHaveValue('');
  });
});
