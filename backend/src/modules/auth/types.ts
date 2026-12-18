import type { User } from '../../generated/prisma/client.js';
import type { Permission } from '../../lib/permissions.js';

export type SessionUser = Pick<User, 'id' | 'name' | 'email' | 'role'>;

export interface Session {
  user: SessionUser;
  permissions: readonly Permission[];
}

/** What `GET /auth/me` answers without a session that works. */
export interface NoSession {
  user: null;
  permissions: readonly [];
}

export interface RegisterResponse {
  status: 'PENDING';
}
