import type { Permission, Session } from '../../api/types';

export interface Auth {
  user: Session['user'];
  can: (permission: Permission) => boolean;
}

/** One of the rules of a new password (SPEC 4.6) */
export interface PasswordRule {
  text: string;
  isMet: (password: string) => boolean;
}

/** What the Sign Up form holds. The second password never leaves the page. */
export interface SignUpValues {
  name: string;
  email: string;
  password: string;
  again: string;
}

export interface SessionState {
  session: Session | null;
  /** The session ended without a logout. */
  expired?: boolean;
}
