import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { createPrismaClient } from '../../src/lib/prisma.js';
import { createTestDatabaseClient } from '../helpers/app.js';
import { createCandidate, createMeeting, createUser, resetDatabase } from '../helpers/database.js';
import { getTestDatabaseUrl } from '../helpers/test-database-url.js';

describe('createPrismaClient', () => {
  const admin = createTestDatabaseClient();
  let db: PrismaClient;

  beforeAll(async () => {
    await resetDatabase(admin);
    // Only connections that are opened after this use the new time zone.
    await admin.$executeRaw`
      DO $$ BEGIN EXECUTE format('ALTER DATABASE %I SET timezone TO %L', current_database(), 'Asia/Bangkok'); END $$`;
    db = createTestDatabaseClient();
  });

  afterAll(async () => {
    await admin.$executeRaw`
      DO $$ BEGIN EXECUTE format('ALTER DATABASE %I RESET timezone', current_database()); END $$`;
    await Promise.all([admin.$disconnect(), db.$disconnect()]);
  });

  async function addMeeting(): Promise<string> {
    const { id: candidateId } = await createCandidate(db);
    const { id: createdById } = await createUser(db);
    const times = { startAt: '2026-12-18T03:00:00.000Z', endAt: '2026-12-18T04:00:00.000Z' };
    return (await createMeeting(db, { candidateId, createdById, ...times })).id;
  }

  // Each test goes around the client on one side. Writing and reading through it would hide two errors that cancel out.
  it('stores times as UTC when the database uses another time zone', async () => {
    const id = await addMeeting();

    const stored = await db.$queryRaw`
      SELECT to_char(start_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI') AS utc FROM meetings WHERE id = ${id}::uuid`;

    expect(stored).toEqual([{ utc: '2026-12-18 03:00' }]);
  });

  it('reads times as UTC when the database uses another time zone', async () => {
    const id = await addMeeting();
    await db.$executeRaw`
      UPDATE meetings SET start_at = '2026-12-20T03:00:00Z', end_at = '2026-12-20T04:00:00Z' WHERE id = ${id}::uuid`;

    const { startAt } = await db.meeting.findUniqueOrThrow({ where: { id } });

    expect(startAt.toISOString()).toBe('2026-12-20T03:00:00.000Z');
  });

  it.each([
    ['-c enable_indexscan=off', 'off'],
    ['', 'on'],
  ])('uses UTC as well as the options %j in the URL', async (options, indexscan) => {
    const url = new URL(getTestDatabaseUrl());
    url.searchParams.set('options', options);
    const withOptions = createPrismaClient(url.href);
    try {
      const settings = await withOptions.$queryRaw`
        SELECT current_setting('TimeZone') AS zone, current_setting('enable_indexscan') AS indexscan`;
      expect(settings).toEqual([{ zone: 'UTC', indexscan }]);
    } finally {
      await withOptions.$disconnect();
    }
  });
});
