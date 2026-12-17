import type { PrismaClient } from '../../generated/prisma/client.js';
import { overlapping } from '../meetings/service.js';
import type { ListInterviewersQuery } from './schema.js';
import type { InterviewerResponse } from './types.js';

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
