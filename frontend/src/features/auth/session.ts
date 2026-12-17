import { useMutation, useMutationState, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { request } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { LoginInput, Session } from '../../api/types';
import type { SessionState } from './types';

const sessionKey = ['session'];
export const loginKey = ['login'];

/** The logout got no usable answer, and neither did the question whether the user is still logged in. */
export class UnconfirmedLogoutError extends Error {
  constructor(cause: unknown) {
    super('It is not known whether the logout worked', { cause });
    this.name = 'UnconfirmedLogoutError';
  }
}

const isUnauthenticated = (error: unknown) => error instanceof ApiError && error.code === 'UNAUTHENTICATED';

async function fetchSession(signal?: AbortSignal): Promise<Session | null> {
  try {
    return await request('get', '/auth/me', { signal });
  } catch (error) {
    // Not being logged in is an answer, not a failure.
    if (isUnauthenticated(error)) return null;
    throw error;
  }
}

/** Call before storing a new state: what one user has loaded is never shown to the next. */
function dropDataOfOthers(client: QueryClient, next: SessionState) {
  const previous = client.getQueryData<SessionState>(sessionKey);
  if (previous?.session?.user.id !== next.session?.user.id) {
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] });
  }
  return next;
}

const changeSession = (client: QueryClient, next: SessionState) =>
  client.setQueryData<SessionState>(sessionKey, dropDataOfOthers(client, next));

function withoutSession(client: QueryClient): SessionState {
  const previous = client.getQueryData<SessionState>(sessionKey);
  return previous?.session ? { session: null, expired: true } : (previous ?? { session: null });
}

/** Called for every failed request. The pages react to the missing session by going to Login. */
export function endExpiredSession(client: QueryClient, error: unknown) {
  if (isUnauthenticated(error)) changeSession(client, withoutSession(client));
}

export function useSession() {
  const client = useQueryClient();
  return useQuery({
    queryKey: sessionKey,
    queryFn: async ({ signal }) => {
      const session = await fetchSession(signal);
      return dropDataOfOthers(client, session ? { session } : withoutSession(client));
    },
  });
}

export function useLogin() {
  const client = useQueryClient();
  const { mutate } = useMutation({
    mutationKey: loginKey,
    mutationFn: (body: LoginInput) => request('post', '/auth/login', { body }),
    onSuccess: (session) => changeSession(client, { session }),
  });
  // Read from the cache: the page can be left and opened again while a login is being sent.
  const latest = useMutationState({ filters: { mutationKey: loginKey }, select: ({ state }) => state }).at(-1);
  return { mutate, isPending: latest?.status === 'pending', error: latest?.error ?? null };
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      try {
        await request('post', '/auth/logout');
      } catch (error) {
        // The answer may have got lost after the server had logged the user out.
        const session = await client
          .fetchQuery({ queryKey: [...sessionKey, 'after-logout'], queryFn: () => fetchSession(), gcTime: 0 })
          .catch((cause: unknown) => {
            throw new UnconfirmedLogoutError(cause);
          });
        if (session) throw error;
      }
    },
    onSuccess: () => changeSession(client, { session: null }),
  });
}
