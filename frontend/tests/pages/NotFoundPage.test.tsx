import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ids, signInAs } from '../../src/mocks/db';
import { expectDashboard } from '../auth-steps';
import { renderApp, setupMockApi } from '../render-app';

setupMockApi();

describe('not found (SPEC 4, every page)', () => {
  it('offers the way back to the dashboard', async () => {
    signInAs(ids.dan);
    const { currentPath } = renderApp('/no/such/page');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Back to Dashboard' }));
    await expectDashboard(currentPath);
  });
});
