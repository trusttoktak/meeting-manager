import type { Role, User } from '../../api/types';

/** What a recruiter does to an account on the Team page (SPEC 4.7) */
export type AccountChange =
  | { action: 'approve'; role: Role }
  | { action: 'role'; role: Role }
  | { action: 'reject' | 'disable' | 'enable' };

/** The confirmation that is open, with the account as it was when it opened */
export interface TeamDialog {
  action: 'reject' | 'disable';
  user: User;
}
