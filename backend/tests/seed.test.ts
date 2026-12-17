import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../src/seed.js';
import { createTestApp, createTestDatabaseClient } from './helpers/app.js';
import { createCandidate, createUser, duringUncommitted, resetDatabase } from './helpers/database.js';

const db = createTestDatabaseClient();
const PASSWORD = 'Interview#2026';

beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

const accounts = () =>
  db.user.findMany({ select: { name: true, email: true, role: true, status: true }, orderBy: { email: 'asc' } });
const login = (email: string, password = PASSWORD) =>
  request(createTestApp(db)).post('/api/auth/login').send({ email, password });

const DEMO_ACCOUNTS = [
  { name: 'Dan', email: 'dan@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  { name: 'Mia', email: 'mia@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  { name: 'Nok', email: 'nok@example.com', role: 'INTERVIEWER', status: 'PENDING' },
  { name: 'Ploy', email: 'ploy@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  { name: 'Demo Recruiter', email: 'recruiter@example.com', role: 'RECRUITER', status: 'ACTIVE' },
];

describe('seedDatabase: demo accounts', () => {
  it('creates the five accounts, which can log in', async () => {
    await seedDatabase(db, PASSWORD);
    expect(await accounts()).toEqual(DEMO_ACCOUNTS);
    await login('recruiter@example.com').expect(200);
    await login('dan@example.com').expect(200);
    await login('nok@example.com').expect(403);
  });

  it('restores role, status and password when it runs again, without adding accounts', async () => {
    await seedDatabase(db, PASSWORD);
    const before = await db.user.findUniqueOrThrow({ where: { email: 'recruiter@example.com' } });
    await db.user.updateMany({ data: { role: 'INTERVIEWER', status: 'DISABLED', passwordHash: 'broken' } });

    await seedDatabase(db, PASSWORD);

    expect(await accounts()).toEqual(DEMO_ACCOUNTS);
    const response = await login('recruiter@example.com').expect(200);
    expect((response.body as { user: { id: string } }).user.id).toBe(before.id);
    for (const name of ['dan', 'mia', 'ploy']) await login(`${name}@example.com`).expect(200);
    // The right password of an account that waits for approval. A wrong one answers 401.
    await login('nok@example.com').expect(403);
  });

  it('does not touch other accounts', async () => {
    const other = await createUser(db, 'Someone', { status: 'DISABLED', role: 'RECRUITER' });
    await seedDatabase(db, PASSWORD);
    expect(await db.user.findUniqueOrThrow({ where: { id: other.id } })).toEqual(other);
  });
});

describe('seedDatabase: sample data', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const meetings = () =>
    db.meeting.findMany({
      include: { candidate: true, interviewers: { include: { user: true } }, feedback: true, activities: true },
    });
  const everything = async () => ({
    candidates: await db.candidate.findMany({ orderBy: { id: 'asc' } }),
    meetings: await db.meeting.findMany({ orderBy: { id: 'asc' } }),
    interviewers: await db.meetingInterviewer.findMany({ orderBy: [{ meetingId: 'asc' }, { userId: 'asc' }] }),
    feedback: await db.feedback.findMany({ orderBy: { id: 'asc' } }),
    notes: await db.candidateNote.findMany({ orderBy: [{ candidateId: 'asc' }, { authorId: 'asc' }] }),
    activities: await db.meetingActivity.findMany({ orderBy: { id: 'asc' } }),
  });

  it('has about 25 meetings in every status, candidates with every outcome, feedback and notes', async () => {
    await seedDatabase(db, PASSWORD);
    const data = await everything();
    expect(data.meetings.length).toBeGreaterThanOrEqual(23);
    expect(data.meetings.length).toBeLessThanOrEqual(27);
    expect(new Set(data.meetings.map(({ status }) => status))).toEqual(new Set(['PENDING', 'CONFIRMED', 'CANCELLED']));
    expect(new Set(data.candidates.map(({ outcome }) => outcome))).toEqual(
      new Set(['IN_PROGRESS', 'PASSED', 'REJECTED']),
    );
    expect(data.feedback.length).toBeGreaterThan(0);
    expect(data.notes.length).toBeGreaterThan(0);
  });

  it('spreads whole-minute times over the next 6 weeks, mostly in the first two, and has a history', async () => {
    await seedDatabase(db, PASSWORD);
    const now = Date.now();
    const starts = (await db.meeting.findMany()).map(({ startAt }) => startAt.getTime());
    expect(starts.every((start) => start % 60_000 === 0)).toBe(true);

    const upcoming = starts.filter((start) => start > now);
    expect(starts.length - upcoming.length).toBeGreaterThan(0);
    expect(Math.max(...upcoming)).toBeGreaterThan(now + 35 * DAY);
    expect(Math.max(...upcoming)).toBeLessThan(now + 43 * DAY);
    expect(upcoming.filter((start) => start < now + 14 * DAY).length).toBeGreaterThan(upcoming.length / 2);
  });

  it('has a candidate who was interviewed more than once', async () => {
    await seedDatabase(db, PASSWORD);
    const held = (await meetings()).filter(({ endAt, status }) => endAt < new Date() && status !== 'CANCELLED');
    const rounds = Map.groupBy(held, ({ candidateId }) => candidateId);
    expect(Math.max(...[...rounds.values()].map((list) => list.length))).toBeGreaterThan(1);
  });

  it('gives the Demo Recruiter 3 or 4 interviews, both in the past and coming up', async () => {
    await seedDatabase(db, PASSWORD);
    const now = new Date();
    const interviews = (await meetings()).filter(({ interviewers }) =>
      interviewers.some(({ user }) => user.email === 'recruiter@example.com'),
    );
    expect(interviews.length).toBeGreaterThanOrEqual(3);
    expect(interviews.length).toBeLessThanOrEqual(4);
    expect(interviews.filter(({ endAt }) => endAt < now).length).toBeGreaterThan(0);
    expect(interviews.filter(({ startAt }) => startAt > now).length).toBeGreaterThan(0);
    expect(interviews.map(({ status }) => status)).not.toContain('CANCELLED');
  });

  it('follows the rules that the database does not check', async () => {
    await seedDatabase(db, PASSWORD);
    const now = new Date();
    expect(await db.meeting.count()).toBeGreaterThan(0);
    for (const { candidate, interviewers, feedback, activities, ...meeting } of await meetings()) {
      expect(meeting.endAt > meeting.startAt, 'R1').toBe(true);
      const isUpcoming = meeting.endAt > now && meeting.status !== 'CANCELLED';
      if (isUpcoming) expect(candidate.outcome, 'R13').toBe('IN_PROGRESS');
      if (meeting.startAt > now || meeting.status === 'CANCELLED') expect(feedback, 'R4 and R6').toEqual([]);
      for (const { authorId, createdAt } of feedback) {
        expect(interviewers.map(({ userId }) => userId), 'R9').toContain(authorId);
        expect(createdAt > meeting.startAt && createdAt <= now, 'R6').toBe(true);
      }
      expect(interviewers.every(({ user }) => user.status === 'ACTIVE')).toBe(true);

      const actions = activities.toSorted((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      expect(actions[0]).toMatchObject({ action: 'CREATED', changes: [], createdAt: meeting.createdAt });
      expect(actions.at(-1)?.createdAt).toEqual(meeting.updatedAt);
      expect(actions.at(-1)?.action === 'CANCELLED').toBe(meeting.status === 'CANCELLED');
      if (meeting.status === 'CONFIRMED') {
        const changes = [{ field: 'status', from: 'PENDING', to: 'CONFIRMED' }];
        expect(actions.at(-1)).toMatchObject({ action: 'UPDATED', changes });
      }
      expect(meeting.updatedAt <= now).toBe(true);
    }
  });

  it('adds, moves and restores nothing when it runs again', async () => {
    await seedDatabase(db, PASSWORD);
    await db.meeting.deleteMany({ where: { status: 'CANCELLED' } });
    await db.candidateNote.deleteMany();
    const before = await everything();
    expect(before.meetings.length).toBeGreaterThan(0);
    await seedDatabase(db, PASSWORD);
    expect(await everything()).toEqual(before);
  });

  it('writes nothing when there is a candidate already', async () => {
    const candidate = await createCandidate(db);
    await seedDatabase(db, PASSWORD);
    expect(await db.candidate.findMany()).toEqual([candidate]);
    expect(await db.meeting.count()).toBe(0);
  });

  it('writes everything or nothing', async () => {
    await db.$executeRaw`ALTER TABLE feedback ADD CONSTRAINT always_fails CHECK (false)`;
    try {
      await expect(seedDatabase(db, PASSWORD)).rejects.toThrow('always_fails');
    } finally {
      await db.$executeRaw`ALTER TABLE feedback DROP CONSTRAINT always_fails`;
    }
    expect(await db.candidate.count()).toBe(0);
    expect(await db.meeting.count()).toBe(0);
  });

  it('waits for another server that is writing its first candidate, and then writes nothing', async () => {
    await duringUncommitted(
      db,
      (tx) => tx.candidate.create({ data: { name: 'Zoe', email: 'zoe@example.com', position: 'QA_ENGINEER' } }),
      () => seedDatabase(db, PASSWORD),
    );
    expect(await db.candidate.count()).toBe(1);
    expect(await db.meeting.count()).toBe(0);
  });

  it('writes the data once when two servers start at the same moment', async () => {
    await seedDatabase(db, PASSWORD);
    const expected = await db.meeting.count();
    expect(expected).toBeGreaterThan(0);
    await resetDatabase(db);
    await Promise.all([seedDatabase(db, PASSWORD), seedDatabase(db, PASSWORD)]);
    expect(await db.meeting.count()).toBe(expected);
  });
});
