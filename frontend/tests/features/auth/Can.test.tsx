import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AuthProvider } from '../../../src/features/auth/AuthProvider';
import { Can } from '../../../src/features/auth/Can';
import { db, ids } from '../../../src/mocks/db';

it('shows its content only to someone with the permission', () => {
  const user = db.users.find(({ id }) => id === ids.dan);
  if (!user) throw new Error('no sample user');
  render(
    <AuthProvider session={{ user, permissions: ['meeting:read'] }}>
      <Can permission="meeting:read">list</Can>
      <Can permission="meeting:create">button</Can>
    </AuthProvider>,
  );
  expect(screen.getByText('list')).toBeInTheDocument();
  expect(screen.queryByText(/button/)).not.toBeInTheDocument();
});
