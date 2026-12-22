import { useMutation, useMutationState, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { request } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { LoginInput, RegisterInput, Session } from '../../api/types';
import type { SessionState } from './types';

const sessionKey = ['session'];
export const loginKey = ['login'];
export const registerKey = ['register'];

/** The logout got no usable answer, and neither did the question whether the user is still logged in. */
export class UnconfirmedLogoutError extends Error {
  constructor(cause: unknown) {
    super('It is not known whether the logout worked', { cause });
    this.name = 'UnconfirmedLogoutError';
  }
}

const isUnauthenticated = (error: unknown) => error instanceof ApiError && error.code === 'UNAUTHENTICATED';

/**
 * Null when nobody is logged in, which /auth/me says with `user: null` (SPEC 8). A server from before that change, such
 * as during a deploy, says it with a 401: not being logged in is an answer, not a failure.
 */
async function fetchSession(signal?: AbortSignal): Promise<Session | null> {
  try {
    const answer = await request('get', '/auth/me', { signal });
    return answer.user === null ? null : answer;
  } catch (error) {
    if (isUnauthenticated(error)) return null;
    throw error;
  }
}

/** A finished login holds the password, and why it failed means nothing once the session has changed. */
function forgetFinishedLogins(client: QueryClient) {
  const cache = client.getMutationCache();
  for (const mutation of cache.findAll({ mutationKey: loginKey })) {
    if (mutation.state.status !== 'pending') cache.remove(mutation);
  }
}

/** Call before storing a new state: what one user has loaded is never shown to the next. */
function dropDataOfOthers(client: QueryClient, next: SessionState) {
  const previous = client.getQueryData<SessionState>(sessionKey);
  if (previous?.session?.user.id !== next.session?.user.id) {
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] });
    forgetFinishedLogins(client);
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
  // The login was still being sent when the session changed. Done now, so the password can go.
  const send = (body: LoginInput, options?: Parameters<typeof mutate>[1]) =>
    mutate(body, {
      ...options,
      onSuccess: (...args) => {
        forgetFinishedLogins(client);
        options?.onSuccess?.(...args);
      },
    });
  return {
    mutate: send,
    isPending: latest?.status === 'pending',
    error: latest?.error ?? null,
    /** Since the session changed. Whatever happened before that no longer matters. */
    hasTried: latest !== undefined,
  };
}

export function useRegister() {
  return useMutation({
    mutationKey: registerKey,
    mutationFn: (body: RegisterInput) => request('post', '/auth/register', { body }),
    // Gone from memory once nothing shows it, because it holds the password
    gcTime: 0,
  });
}

export function useLogout() {
  const client = useQueryClient();
  // What has gone wrong so far, as the logout goes on to ask for the session (SPEC 10: a 502 is told at once)
  const [failure, setFailure] = useState<Error | null>(null);
  const note = (error: unknown) => {
    if (error instanceof Error) setFailure(error);
    throw error;
  };
  const logout = useMutation({
    mutationFn: async () => {
      try {
        await request('post', '/auth/logout').catch(note);
      } catch (error) {
        // The answer may have got lost after the server had logged the user out.
        const session = await client
          .fetchQuery({ queryKey: [...sessionKey, 'after-logout'], queryFn: () => fetchSession().catch(note), gcTime: 0 })
          .catch((cause: unknown) => {
            throw new UnconfirmedLogoutError(cause);
          });
        if (session) throw error;
      }
    },
    onSuccess: () => changeSession(client, { session: null }),
    // Before the next try, which must not start with what went wrong in this one
    onSettled: () => setFailure(null),
  });
  return { ...logout, failureReason: logout.isPending ? failure : logout.failureReason };
}
