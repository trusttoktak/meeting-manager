import type { PrismaClient, User } from '../../generated/prisma/client.js';
import { AppError, notFound } from '../../lib/errors.js';
import type { SessionUser } from '../auth/types.js';
import { overlapping } from '../meetings/service.js';
import type { ListInterviewersQuery, UpdateUserInput } from './schema.js';
import type { InterviewerResponse, UserResponse } from './types.js';

/** Everyone with an active account can interview, recruiters too. */
export async function listInterviewers(
  db: PrismaClient,
  { startAt, endAt, excludeMeetingId }: ListInterviewersQuery,
): Promise<InterviewerResponse[]> {
  const users = await db.user.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true, name: true, email: true, role: true },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  });
  if (!startAt || !endAt) return users.map((user) => ({ ...user, available: null }));

  const conflicts = await db.meetingInterviewer.findMany({
    where: { ...overlapping({ startAt, endAt }), meetingId: { not: excludeMeetingId } },
    select: { userId: true },
  });
  const busy = new Set(conflicts.map(({ userId }) => userId));
  return users.map((user) => ({ ...user, available: !busy.has(user.id) }));
}

const toUser = ({ id, name, email, role, status, createdAt }: User): UserResponse => ({
  id,
  name,
  email,
  role,
  status,
  createdAt: createdAt.toISOString(),
});

export async function listUsers(db: PrismaClient): Promise<UserResponse[]> {
  const users = await db.user.findMany({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
  return users.map(toUser);
}

/** An unknown id has to be reported before a broken body, so routes call this before they parse one. */
export async function checkUserId(db: PrismaClient, id: string): Promise<void> {
  if ((await db.user.count({ where: { id } })) === 0) throw notFound();
}

export async function updateUser(
  db: PrismaClient,
  actor: SessionUser,
  id: string,
  input: UpdateUserInput,
): Promise<UserResponse> {
  // R11
  if (id === actor.id) {
    throw new AppError(409, 'CANNOT_CHANGE_SELF', 'You cannot change the role or status of your own account.');
  }
  return toUser(await db.user.update({ where: { id }, data: input }));
}
