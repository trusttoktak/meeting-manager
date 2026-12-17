import type { User } from '../../generated/prisma/client.js';
import type { Permission } from '../../lib/permissions.js';

export type SessionUser = Pick<User, 'id' | 'name' | 'email' | 'role'>;

export interface Session {
  user: SessionUser;
  permissions: readonly Permission[];
}

export interface RegisterResponse {
  status: 'PENDING';
}
