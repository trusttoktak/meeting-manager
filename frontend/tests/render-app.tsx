import { render } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { createMemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import { createQueryClient } from '../src/api/queryClient';
import { App } from '../src/App';
import { resetDb } from '../src/mocks/db';
import { handlers } from '../src/mocks/handlers';
import { routes } from '../src/routes';
import { stubDevice } from './system-theme';

/** Starts the mock API for a test file and gives every test fresh sample data. */
export function setupMockApi() {
  const server = setupServer(...handlers);
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
  beforeEach(() => {
    resetDb();
    stubDevice();
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
  return server;
}

/** Opens the whole app at a path, as if it was typed in the address bar. */
export function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const queryClient = createQueryClient();
  render(<App router={router} queryClient={queryClient} />);
  const currentPath = () => router.state.location.pathname + router.state.location.search + router.state.location.hash;
  return { router, queryClient, currentPath };
}
