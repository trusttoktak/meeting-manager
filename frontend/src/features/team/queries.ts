import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { request } from '../../api/client';
import type { User } from '../../api/types';
import { useAuth } from '../auth/useAuth';
import { bodyOf, doneTexts } from './labels';
import type { AccountChange } from './types';

const usersKey = ['users'];
/** One per account, so that a second press is noticed before the button shows that it is busy */
export const accountKey = (id: string) => ['users', id];
/** Every change of an account that is being saved */
export const accountsKey = usersKey;

/** Every account, oldest first */
export function useUsers({ enabled = true } = {}) {
  return useQuery({
    queryKey: usersKey,
    queryFn: ({ signal }) => request('get', '/users', { signal }),
    enabled,
  });
}

/** For the menu. Asked again on every other page and when the user comes back to the tab, never on a timer (SPEC 4.7). */
export function useWaitingCount() {
  const canManage = useAuth().can('user:manage');
  const { pathname } = useLocation();
  const users = useUsers({ enabled: canManage });
  const { refetch } = users;
  useEffect(() => {
    // Joins a request that is on its way, such as the one of the Team page itself
    if (canManage) void refetch({ cancelRefetch: false });
  }, [pathname, canManage, refetch]);
  return users.data?.data.filter((user) => user.status === 'PENDING').length ?? 0;
}

/** A change of one account. Someone else may have changed it first, so a failure reloads too. */
export function useChangeAccount<Input = void>(id: string, changeOf: (input: Input) => AccountChange) {
  const client = useQueryClient();
  const { message } = App.useApp();
  return useMutation({
    mutationKey: accountKey(id),
    mutationFn: (input: Input) => request('patch', '/users/{id}', { path: { id }, body: bodyOf(changeOf(input)) }),
    onSuccess: async (changed, input) => {
      void message.success(doneTexts[changeOf(input).action]);
      // An answer from before the change may still be on its way.
      await client.cancelQueries({ queryKey: usersKey, exact: true });
      client.setQueryData<{ data: User[] }>(usersKey, (old) => old && { data: old.data.map((user) => (user.id === changed.id ? changed : user)) });
      void client.invalidateQueries({ queryKey: usersKey, exact: true });
    },
    onError: () => void client.invalidateQueries({ queryKey: usersKey, exact: true }),
  });
}
