import type { PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/errors.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { ROLE_PERMISSIONS } from '../../lib/permissions.js';
import { isUniqueViolation } from '../../lib/transaction.js';
import type { LoginInput, RegisterInput } from './schema.js';
import type { NoSession, RegisterResponse, Session, SessionUser } from './types.js';

export function toSession({ id, name, email, role }: SessionUser): Session {
  return { user: { id, name, email, role }, permissions: ROLE_PERMISSIONS[role] };
}

export const NO_SESSION: NoSession = { user: null, permissions: [] };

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

/** The account waits for a recruiter, so this does not start a session. Role and status are the database defaults. */
export async function register(
  db: PrismaClient,
  { name, email, password }: RegisterInput,
): Promise<RegisterResponse> {
  const passwordHash = await hashPassword(password);
  try {
    await db.user.create({ data: { name, email, passwordHash } });
  } catch (error) {
    // The unique constraint also covers two people who register the same email at the same moment.
    if (isUniqueViolation(error)) throw new AppError(409, 'EMAIL_TAKEN', 'This email already has an account.');
    throw error;
  }
  return { status: 'PENDING' };
}
