import { Navigate, Outlet } from 'react-router';
import type { Permission } from '../../api/types';
import { useAuth } from './useAuth';

/** For pages that a user without the permission has no use for (SPEC 3). */
export function RequirePermission({ permission }: { permission: Permission }) {
  return useAuth().can(permission) ? <Outlet /> : <Navigate to="/" replace />;
}
