import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { Prisma, type Candidate, type User } from '../../src/generated/prisma/client.js';
import { createPrismaClient } from '../../src/lib/prisma.js';
import {
  createCandidate,
  createMeeting,
  createUser,
  duringUncommitted,
  resetDatabase,
  type MeetingOptions,
} from '../helpers/database.js';
import { getTestDatabaseUrl } from '../helpers/test-database-url.js';

const db = createPrismaClient(getTestDatabaseUrl());

const at = (time: string) => `2030-01-10T${time}:00.000Z`;

let recruiter: User;
let dan: User;
let mia: User;
let alice: Candidate;
let bob: Candidate;

beforeEach(async () => {
  await resetDatabase(db);
  recruiter = await createUser(db, 'Recruiter');
  dan = await createUser(db, 'Dan');
  mia = await createUser(db, 'Mia');
  alice = await createCandidate(db, 'Alice');
  bob = await createCandidate(db, 'Bob');
});

afterAll(() => db.$disconnect());

/** Reads the exact fields that Prisma 7 fills in, so that this fails if a new version moves them. */
function violation(error: unknown): string {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
  expect(error.code).toBe('P2039');
  expect(error.meta).toMatchObject({
    driverAdapterError: {
      cause: { originalCode: '23P01', originalMessage: expect.stringContaining('exclusion constraint') as string },
    },
  });
  const { cause } = error.meta?.driverAdapterError as { cause: { originalCode: string; originalMessage: string } };
  return `${cause.originalCode} ${cause.originalMessage}`;
}

async function rejection(promise: Promise<unknown>): Promise<string> {
  return promise.then(
    () => 'resolved',
    (error: unknown) => violation(error),
  );
}

/** Holds the first booking open until the second one is waiting on it. */
const bookTogether = (first: MeetingOptions, second: MeetingOptions): Promise<string> =>
  duringUncommitted(
    db,
    (tx) => createMeeting(tx, first),
    () => rejection(createMeeting(db, second)),
  );

describe('R3: meetings_no_overlap', () => {
  const book = (start: string, end: string, candidate = alice, status: 'PENDING' | 'CANCELLED' = 'PENDING') =>
    createMeeting(db, {
      candidateId: candidate.id,
      createdById: recruiter.id,
      startAt: at(start),
      endAt: at(end),
      status,
    });

  it('R3: rejects overlapping meetings for the same candidate', async () => {
    await book('10:00', '11:00');
    expect(await rejection(book('10:30', '11:30'))).toContain('meetings_no_overlap');
    expect(await db.meeting.count()).toBe(1);
  });

  it('R3: allows back-to-back meetings', async () => {
    await book('10:00', '11:00');
    await book('11:00', '12:00');
    await book('09:00', '10:00');
    expect(await db.meeting.count()).toBe(3);
  });

  it('R3: ignores cancelled meetings', async () => {
    await book('10:00', '11:00', alice, 'CANCELLED');
    await book('10:00', '11:00');
    expect(await db.meeting.count()).toBe(2);
  });

  it('R3: allows different candidates at the same time', async () => {
    await book('10:00', '11:00', alice);
    await book('10:00', '11:00', bob);
    expect(await db.meeting.count()).toBe(2);
  });

  it('R3: rejects moving a meeting onto another one', async () => {
    await book('10:00', '11:00');
    const later = await book('12:00', '13:00');
    const move = db.meeting.update({ where: { id: later.id }, data: { startAt: at('10:30') } });
    expect(await rejection(move)).toContain('meetings_no_overlap');
  });

  it('R3: lets only one of two simultaneous bookings through', async () => {
    const base = { candidateId: alice.id, createdById: recruiter.id };
    const result = await bookTogether(
      { ...base, startAt: at('10:00'), endAt: at('11:00') },
      { ...base, startAt: at('10:30'), endAt: at('11:30') },
    );
    expect(result).toContain('23P01');
    expect(result).toContain('meetings_no_overlap');
    expect(await db.meeting.count()).toBe(1);
  });
});

describe('R8: interviewers_no_overlap', () => {
  const book = (candidate: Candidate, start: string, end: string, interviewers: User[]) =>
    createMeeting(db, {
      candidateId: candidate.id,
      createdById: recruiter.id,
      startAt: at(start),
      endAt: at(end),
      interviewerIds: interviewers.map((user) => user.id),
    });

  it('R8: rejects overlapping meetings for the same interviewer and keeps nothing of the failed one', async () => {
    await book(alice, '10:00', '11:00', [dan]);
    expect(await rejection(book(bob, '10:30', '11:30', [mia, dan]))).toContain('interviewers_no_overlap');
    expect(await db.meeting.count()).toBe(1);
    expect(await db.meetingInterviewer.count()).toBe(1);
  });

  it('R8: allows back-to-back meetings and different interviewers', async () => {
    await book(alice, '10:00', '11:00', [dan]);
    await book(bob, '11:00', '12:00', [dan]);
    await book(bob, '10:00', '11:00', [mia]);
    expect(await db.meeting.count()).toBe(3);
  });

  it('R8: rejects moving a meeting when its interviewer is busy at the new time', async () => {
    await book(alice, '10:00', '11:00', [dan]);
    const later = await book(bob, '12:00', '13:00', [dan]);
    const move = db.meeting.update({ where: { id: later.id }, data: { startAt: at('10:30') } });
    expect(await rejection(move)).toContain('interviewers_no_overlap');
  });

  it('R8: frees the interviewer when the meeting is cancelled', async () => {
    const first = await book(alice, '10:00', '11:00', [dan]);
    await db.meeting.update({ where: { id: first.id }, data: { status: 'CANCELLED' } });
    await book(bob, '10:00', '11:00', [dan]);
    expect(await db.meeting.count()).toBe(2);
  });

  it('R8: lets only one of two simultaneous bookings through', async () => {
    const result = await bookTogether(
      { candidateId: alice.id, createdById: recruiter.id, startAt: at('10:00'), endAt: at('11:00'), interviewerIds: [dan.id] },
      { candidateId: bob.id, createdById: recruiter.id, startAt: at('10:30'), endAt: at('11:30'), interviewerIds: [dan.id] },
    );
    expect(result).toContain('23P01');
    expect(result).toContain('interviewers_no_overlap');
    expect(await db.meeting.count()).toBe(1);
  });
});

describe('meeting_interviewers copies', () => {
  it('follows the time and status of the meeting', async () => {
    const meeting = await createMeeting(db, {
      candidateId: alice.id,
      createdById: recruiter.id,
      startAt: at('10:00'),
      endAt: at('11:00'),
      interviewerIds: [dan.id],
    });
    await db.meeting.update({
      where: { id: meeting.id },
      data: { startAt: at('14:00'), endAt: at('15:00'), status: 'CANCELLED' },
    });

    const copy = await db.meetingInterviewer.findFirstOrThrow();
    expect(copy.startAt.toISOString()).toBe(at('14:00'));
    expect(copy.endAt.toISOString()).toBe(at('15:00'));
    expect(copy.status).toBe('CANCELLED');
  });

  it('deletes interviewers, feedback and activity with the meeting, but keeps the candidate', async () => {
    const meeting = await createMeeting(db, {
      candidateId: alice.id,
      createdById: recruiter.id,
      startAt: at('10:00'),
      endAt: at('11:00'),
      interviewerIds: [dan.id],
    });
    await db.feedback.create({ data: { meetingId: meeting.id, authorId: dan.id, rating: 4, comment: 'Good' } });
    await db.meetingActivity.create({ data: { meetingId: meeting.id, actorId: recruiter.id, action: 'CREATED' } });

    await db.meeting.delete({ where: { id: meeting.id } });

    expect(await db.meetingInterviewer.count()).toBe(0);
    expect(await db.feedback.count()).toBe(0);
    expect(await db.meetingActivity.count()).toBe(0);
    expect(await db.candidate.count()).toBe(2);
  });
});
