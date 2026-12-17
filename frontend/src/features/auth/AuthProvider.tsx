import { useMemo, type ReactNode } from 'react';
import type { Permission, Session } from '../../api/types';
import { AuthContext } from './useAuth';

export function AuthProvider({ session, children }: { session: Session; children: ReactNode }) {
  const auth = useMemo(
    () => ({ user: session.user, can: (permission: Permission) => session.permissions.includes(permission) }),
    [session],
  );
  return <AuthContext value={auth}>{children}</AuthContext>;
}
