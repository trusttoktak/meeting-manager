import type { Role } from '../generated/prisma/client.js';

const INTERVIEWER_PERMISSIONS = [
  'meeting:read',
  'candidate:read',
  'candidate:update-notes',
  'feedback:create',
] as const;

const RECRUITER_PERMISSIONS = [
  ...INTERVIEWER_PERMISSIONS,
  'meeting:create',
  'meeting:update',
  'meeting:cancel',
  'meeting:delete',
  'candidate:update',
  'candidate:update-outcome',
  'feedback:create-any',
  'user:manage',
] as const;

export type Permission = (typeof RECRUITER_PERMISSIONS)[number];

/** The only place that says what a role may do (R7). Everything else checks permissions, never role names. */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  RECRUITER: RECRUITER_PERMISSIONS,
  INTERVIEWER: INTERVIEWER_PERMISSIONS,
};

export function hasPermission(user: { role: Role }, permission: Permission): boolean {
  return ROLE_PERMISSIONS[user.role].includes(permission);
}
