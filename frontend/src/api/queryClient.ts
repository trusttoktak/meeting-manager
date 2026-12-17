import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { endExpiredSession } from '../features/auth/session';
import { isWakingError } from './errors';

// Long enough for a sleeping server, which takes about a minute (SPEC 10)
const WAKING_RETRIES = 20;
const WAKING_RETRY_DELAY = 5_000;

export function createQueryClient() {
  const onError = (error: unknown) => endExpiredSession(client, error);
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        // Without this, requests wait silently while the browser is offline.
        networkMode: 'always',
        retry: (failures, error) => isWakingError(error) && failures < WAKING_RETRIES,
        retryDelay: WAKING_RETRY_DELAY,
      },
      // Never repeated automatically: the first attempt may have been saved.
      mutations: { networkMode: 'always', retry: false },
    },
  });
  return client;
}
