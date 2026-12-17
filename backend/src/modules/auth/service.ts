import type { PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/errors.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { ROLE_PERMISSIONS } from '../../lib/permissions.js';
import type { LoginInput } from './schema.js';
import type { Session, SessionUser } from './types.js';

export function toSession({ id, name, email, role }: SessionUser): Session {
  return { user: { id, name, email, role }, permissions: ROLE_PERMISSIONS[role] };
}

/** Compared against when the email is unknown, so that the answer takes as long as for a wrong password. */
const unknownUserHash = hashPassword('no account has this password');

export async function login(db: PrismaClient, { email, password }: LoginInput): Promise<Session> {
  const user = await db.user.findUnique({ where: { email } });
  const matches = await verifyPassword(user?.passwordHash ?? (await unknownUserHash), password);
  if (!user || !matches) throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');

  if (user.status === 'PENDING') {
    throw new AppError(403, 'ACCOUNT_PENDING', 'Your account is waiting for approval.');
  }
  if (user.status === 'DISABLED') {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account has been disabled.');
  }
  return toSession(user);
}
