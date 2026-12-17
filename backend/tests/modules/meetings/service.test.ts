import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Candidate, User } from '../../../src/generated/prisma/client.js';
import { candidateOverlap, interviewerOverlap } from '../../../src/modules/meetings/service.js';
import { createTestDatabaseClient } from '../../helpers/app.js';
import { createCandidate, createMeeting, createUser, resetDatabase } from '../../helpers/database.js';
import { hoursFromNow } from '../../helpers/time.js';

const db = createTestDatabaseClient();

let recruiter: User;
let dan: User;
let alice: Candidate;

beforeEach(async () => {
  await resetDatabase(db);
  recruiter = await createUser(db, 'Rin', { role: 'RECRUITER' });
  dan = await createUser(db, 'Dan');
  alice = await createCandidate(db, 'Alice');
});
afterAll(() => db.$disconnect());

describe('overlap errors', () => {
  it('have no details when the other meeting has disappeared in the meantime', async () => {
    const booking = {
      candidateId: alice.id,
      interviewerIds: [dan.id],
      startAt: new Date(hoursFromNow(24)),
      endAt: new Date(hoursFromNow(25)),
    };
    await createMeeting(db, {
      ...booking,
      createdById: recruiter.id,
      startAt: hoursFromNow(24),
      endAt: hoursFromNow(25),
      status: 'CANCELLED',
    });
    expect(await candidateOverlap(db, booking)).toMatchObject({ status: 409, details: undefined });
    expect(await interviewerOverlap(db, booking)).toMatchObject({ status: 409, details: undefined });
  });
});
