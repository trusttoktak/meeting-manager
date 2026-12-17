import type { ReactNode } from 'react';
import type { Permission } from '../../api/types';
import { useAuth } from './useAuth';

/** Shows its content to users with the permission. The API is what really protects an action. */
export function Can({ permission, children }: { permission: Permission; children: ReactNode }) {
  return useAuth().can(permission) && children;
}
