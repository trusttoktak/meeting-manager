import type { Role, UserUpdateInput } from '../../api/types';
import type { AccountChange } from './types';

export const roleLabels: Record<Role, string> = {
  RECRUITER: 'Recruiter',
  INTERVIEWER: 'Interviewer',
};

export const roleOptions = Object.entries(roleLabels).map(([value, label]) => ({ value: value as Role, label }));

export const doneTexts: Record<AccountChange['action'], string> = {
  approve: 'Account approved',
  reject: 'Request rejected',
  role: 'Role changed',
  disable: 'Account disabled',
  enable: 'Account enabled',
};

/** A rejected request is a disabled account, which can be enabled later (SPEC 3). */
export function bodyOf(change: AccountChange): UserUpdateInput {
  switch (change.action) {
    case 'approve':
      return { status: 'ACTIVE', role: change.role };
    case 'role':
      return { role: change.role };
    case 'enable':
      return { status: 'ACTIVE' };
    case 'reject':
    case 'disable':
      return { status: 'DISABLED' };
  }
}
