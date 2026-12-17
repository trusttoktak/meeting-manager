import type { Permission, Session } from '../../api/types';

export interface Auth {
  user: Session['user'];
  can: (permission: Permission) => boolean;
}

export interface SessionState {
  session: Session | null;
  /** The session ended without a logout. */
  expired?: boolean;
}
