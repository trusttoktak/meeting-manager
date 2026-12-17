import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { Permission } from '../../../src/api/types';
import { AuthProvider } from '../../../src/features/auth/AuthProvider';
import { useAuth } from '../../../src/features/auth/useAuth';
import { db, ids } from '../../../src/mocks/db';

const Answer = ({ permission }: { permission: Permission }) => (useAuth().can(permission) ? 'yes' : 'no');

it.each([
  ['meeting:read', 'yes'],
  ['meeting:create', 'no'],
] as const)('answers whether the user has %s from the permissions of the session', (permission, answer) => {
  const user = db.users.find(({ id }) => id === ids.dan);
  if (!user) throw new Error('no sample user');
  render(
    <AuthProvider session={{ user, permissions: ['meeting:read'] }}>
      <Answer permission={permission} />
    </AuthProvider>,
  );
  expect(screen.getByText(answer)).toBeInTheDocument();
});
