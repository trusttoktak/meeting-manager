import { randomUUID } from 'node:crypto';
import type { Candidate, Meeting, Prisma, PrismaClient, User } from '../../src/generated/prisma/client.js';

export async function resetDatabase(db: PrismaClient): Promise<void> {
  await db.$executeRaw`TRUNCATE users, candidates, meetings, meeting_interviewers, meeting_activities, feedback, candidate_notes`;
}

export function createUser(
  db: PrismaClient,
  name = 'Dan',
  data: Partial<Pick<User, 'email' | 'passwordHash' | 'role' | 'status'>> = {},
): Promise<User> {
  return db.user.create({
    data: { name, email: `${randomUUID()}@example.com`, passwordHash: 'not-a-real-hash', status: 'ACTIVE', ...data },
  });
}

export function createCandidate(
  db: PrismaClient,
  name = 'Alice',
  data: Partial<Pick<Candidate, 'email' | 'position' | 'outcome'>> = {},
): Promise<Candidate> {
  return db.candidate.create({
    data: { name, email: `${randomUUID()}@example.com`, position: 'SOFTWARE_ENGINEER', ...data },
  });
}

export interface MeetingOptions {
  id?: string;
  candidateId: string;
  createdById: string;
  startAt: string;
  endAt: string;
  title?: string;
  description?: string;
  status?: Meeting['status'];
  interviewerIds?: string[];
}

export function createMeeting(
  db: Pick<PrismaClient, 'meeting'>,
  { interviewerIds = [], ...data }: MeetingOptions,
): Promise<Meeting> {
  return db.meeting.create({
    data: {
      title: 'Interview',
      type: 'ONSITE',
      ...data,
      interviewers: { create: interviewerIds.map((userId) => ({ userId })) },
    },
  });
}

/** Resolves once some query is waiting for a lock, so that two requests really overlap in time. */
export async function waitForBlockedQuery(db: PrismaClient): Promise<void> {
  for (let i = 0; i < 100; i++) {
    const blocked = await db.$queryRaw<unknown[]>`
      SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0`;
    if (blocked.length > 0) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('No query ever waited for a lock.');
}

/**
 * Makes `change` in a transaction, starts `action` while that change is not committed yet, waits until the action is
 * blocked by it, and only then commits.
 */
export async function duringUncommitted<T>(
  db: PrismaClient,
  change: (tx: Prisma.TransactionClient) => Promise<unknown>,
  action: () => PromiseLike<T>,
): Promise<T> {
  const running = await db.$transaction(async (tx) => {
    await change(tx);
    const started = Promise.resolve(action());
    // Reported by the caller, which awaits it after the commit.
    started.catch(() => undefined);
    await waitForBlockedQuery(db);
    return { started };
  });
  return running.started;
}
