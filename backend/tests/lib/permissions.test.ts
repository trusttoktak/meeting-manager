import { expect, it } from 'vitest';
import { ROLE_PERMISSIONS } from '../../src/lib/permissions.js';

// Copied from the permission table in SPEC section 5.
const both = ['meeting:read', 'candidate:read', 'candidate:update-notes', 'feedback:create'];
const recruiterOnly = [
  'meeting:create',
  'meeting:update',
  'meeting:cancel',
  'meeting:delete',
  'candidate:update',
  'feedback:create-any',
  'candidate:update-outcome',
  'user:manage',
];

it('R7: gives each role exactly the permissions in the spec', () => {
  expect([...ROLE_PERMISSIONS.INTERVIEWER].sort()).toEqual([...both].sort());
  expect([...ROLE_PERMISSIONS.RECRUITER].sort()).toEqual([...both, ...recruiterOnly].sort());
});
