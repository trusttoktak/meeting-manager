import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Candidate, User } from '../../../src/generated/prisma/client.js';
import { cookieFor, createTestApp, createTestDatabaseClient } from '../../helpers/app.js';
import { createCandidate, createMeeting, createUser, duringUncommitted, resetDatabase } from '../../helpers/database.js';
import { errorOf, fieldsOf } from '../../helpers/http.js';
import { hoursFromNow } from '../../helpers/time.js';

const db = createTestDatabaseClient();
const app = createTestApp(db);

let recruiter: User;
let dan: User;
let mia: User;
let alice: Candidate;

beforeEach(async () => {
  await resetDatabase(db);
  recruiter = await createUser(db, 'Rin', { role: 'RECRUITER' });
  dan = await createUser(db, 'Dan', { email: 'dan@example.com' });
  mia = await createUser(db, 'Mia', { email: 'mia@example.com' });
  alice = await createCandidate(db, 'Alice', { email: 'alice@example.com' });
});
afterAll(() => db.$disconnect());

const book = (body: object, user: User = recruiter) =>
  request(app).post('/api/meetings').set('Cookie', cookieFor(user)).send(body);
const slot = (start = 24, end = start + 1) => ({ startAt: hoursFromNow(start), endAt: hoursFromNow(end), type: 'ZOOM' });

describe('POST /api/meetings', () => {
  it('books a meeting with an existing candidate', async () => {
    const times = slot();
    const response = await book({
      candidateId: alice.id,
      title: '  Round 2 – System design ',
      description: ' Bring a laptop ',
      ...times,
      status: 'CONFIRMED',
      interviewerIds: [mia.id, dan.id],
    });
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String) as string,
      title: 'Round 2 – System design',
      description: 'Bring a laptop',
      ...times,
      status: 'CONFIRMED',
      candidate: {
        id: alice.id,
        name: 'Alice',
        email: 'alice@example.com',
        position: 'SOFTWARE_ENGINEER',
        outcome: 'IN_PROGRESS',
      },
      interviewers: [
        { id: dan.id, name: 'Dan', email: 'dan@example.com' },
        { id: mia.id, name: 'Mia', email: 'mia@example.com' },
      ],
      createdAt: expect.stringMatching(/^\d{4}-.*\.\d{3}Z$/) as string,
      updatedAt: expect.stringMatching(/^\d{4}-.*\.\d{3}Z$/) as string,
    });

    const { id } = response.body as { id: string };
    const read = await request(app).get(`/api/meetings/${id}`).set('Cookie', cookieFor(dan));
    expect(read.status).toBe(200);
    expect(read.body).toEqual(response.body);
  });

  it('creates a new candidate together with the meeting and fills in the defaults', async () => {
    const response = await book({
      candidate: { name: ' Bob ', email: ' BOB@Example.com ', position: 'FULLSTACK_ENGINEER' },
      title: '   ',
      ...slot(),
    });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      title: 'Bob – Full Stack Engineer',
      description: null,
      status: 'PENDING',
      interviewers: [],
      candidate: { name: 'Bob', email: 'bob@example.com', position: 'FULLSTACK_ENGINEER', outcome: 'IN_PROGRESS' },
    });
  });

  it('turns a time with an offset into UTC', async () => {
    const response = await book({
      candidateId: alice.id,
      type: 'ONSITE',
      startAt: '2099-01-10T10:00:00+07:00',
      endAt: '2099-01-10T11:00:00+07:00',
    });
    expect(response.body).toMatchObject({ startAt: '2099-01-10T03:00:00.000Z', endAt: '2099-01-10T04:00:00.000Z' });
  });

  it('records who created the meeting', async () => {
    const { id } = (await book({ candidateId: alice.id, ...slot() })).body as { id: string };
    const activity = await db.meetingActivity.findMany();
    expect(activity).toMatchObject([{ meetingId: id, actorId: recruiter.id, action: 'CREATED', changes: [] }]);
    expect((await db.meeting.findUniqueOrThrow({ where: { id } })).createdById).toBe(recruiter.id);
  });
});

describe('POST /api/meetings: permissions', () => {
  it('answers 401 without a session', async () => {
    await request(app).post('/api/meetings').send({}).expect(401);
  });

  it('R7: answers 403 to an interviewer, before looking at the body', async () => {
    const response = await book({ nonsense: true }, dan);
    expect(response.status).toBe(403);
    expect(errorOf(response).code).toBe('FORBIDDEN');
  });
});

describe('POST /api/meetings: validation', () => {
  it.each<[string, () => object, string[]]>([
    ['R1: end before start', () => ({ ...slot(24, 23) }), ['endAt']],
    ['R1: end equal to start', () => ({ ...slot(24, 24) }), ['endAt']],
    ['R2: start in the past', () => ({ ...slot(-1, 1) }), ['startAt']],
    ['no times', () => ({ startAt: undefined, endAt: undefined }), ['endAt', 'startAt']],
    ['a time without an offset', () => ({ startAt: '2099-01-10T10:00:00' }), ['startAt']],
    ['a year that PostgreSQL cannot store', () => ({ endAt: '9999-12-31T23:59:59-07:00' }), ['endAt']],
    ['a cancelled status', () => ({ status: 'CANCELLED' }), ['status']],
    ['an unknown type', () => ({ type: 'PHONE' }), ['type']],
    ['a long title', () => ({ title: 'x'.repeat(201) }), ['title']],
    ['a long description', () => ({ description: 'x'.repeat(5001) }), ['description']],
    ['a NUL character', () => ({ description: 'a\u0000b' }), ['description']],
    ['an unknown field', () => ({ location: 'HQ' }), ['location']],
    ['a malformed candidate id', () => ({ candidateId: 'nope' }), ['candidateId']],
    ['neither candidate nor candidateId', () => ({ candidateId: undefined }), ['candidate']],
    [
      'both candidate and candidateId',
      () => ({ candidate: { name: 'Bob', email: 'bob@example.com', position: 'QA_ENGINEER' } }),
      ['candidate'],
    ],
    [
      'a broken new candidate',
      () => ({ candidateId: undefined, candidate: { name: ' ', email: 'nope', position: 'CEO' } }),
      ['candidate.email', 'candidate.name', 'candidate.position'],
    ],
    ['a malformed interviewer id', () => ({ interviewerIds: ['nope'] }), ['interviewerIds']],
    ['a repeated interviewer', () => ({ interviewerIds: [dan.id, dan.id.toUpperCase()] }), ['interviewerIds']],
  ])('rejects %s', async (_case, change, fields) => {
    const response = await book({ candidateId: alice.id, ...slot(), ...change() });
    expect(response.status).toBe(400);
    expect(errorOf(response).code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)?.sort()).toEqual(fields);
    expect(await db.meeting.count()).toBe(0);
  });

  it('rejects more than 10 interviewers', async () => {
    const users = await Promise.all(Array.from({ length: 11 }, (_, i) => createUser(db, `User ${i}`)));
    const ids = users.map((user) => user.id);
    expect(fieldsOf(await book({ candidateId: alice.id, ...slot(), interviewerIds: ids }))).toEqual(['interviewerIds']);
    await book({ candidateId: alice.id, ...slot(), interviewerIds: ids.slice(1) }).expect(201);
  });

  it('rejects interviewers who do not exist or are not active, and names them when possible', async () => {
    const nok = await createUser(db, 'Nok', { status: 'PENDING' });
    const interviewerIds = [dan.id, nok.id, '5d20c1de-3c55-4a0e-9f3b-1f4f6c1b7a10'];
    const response = await book({ candidateId: alice.id, ...slot(), interviewerIds });
    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['interviewerIds', 'interviewerIds']);
    const messages = errorOf(response).details?.map((detail) => detail.message).join(' ');
    expect(messages).toContain('Nok');
    expect(messages).not.toContain('Dan');
  });
});

describe('POST /api/meetings: interviewers', () => {
  it('reports an unknown interviewer (400) before an unknown candidate (404) or a known email (409)', async () => {
    const unknownId = '00000000-0000-4000-8000-000000000000';
    const candidates = [
      { candidateId: unknownId },
      { candidate: { name: 'Alice', email: alice.email, position: 'QA_ENGINEER' } },
    ];
    for (const candidate of candidates) {
      const response = await book({ ...candidate, ...slot(), interviewerIds: [unknownId] });
      expect(response.status).toBe(400);
      expect(fieldsOf(response)).toEqual(['interviewerIds']);
    }
  });

  it('rejects someone whose account is being disabled while the booking waits for the candidate', async () => {
    const response = await duringUncommitted(
      db,
      async (tx) => {
        await tx.candidate.update({ where: { id: alice.id }, data: { name: 'Alicia' } });
        await tx.user.update({ where: { id: dan.id }, data: { status: 'DISABLED' } });
      },
      () => book({ candidateId: alice.id, ...slot(), interviewerIds: [dan.id] }),
    );
    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['interviewerIds']);
  });
});

describe('POST /api/meetings: candidates', () => {
  it('answers 404 to a candidateId that does not exist, but only after validation', async () => {
    const body = { candidateId: '77a1b0a2-6a0d-4d0e-8b0a-0d5b3a5f2c11', ...slot() };
    expect(errorOf(await book(body).expect(404)).code).toBe('NOT_FOUND');
    await book({ ...body, interviewerIds: ['5d20c1de-3c55-4a0e-9f3b-1f4f6c1b7a10'] }).expect(400);
  });

  it.each(['PASSED', 'REJECTED'] as const)('R12: rejects a candidate whose outcome is %s', async (outcome) => {
    const closed = await createCandidate(db, 'Closed', { outcome });
    const response = await book({ candidateId: closed.id, ...slot() });
    expect(response.status).toBe(409);
    expect(errorOf(response).code).toBe('CANDIDATE_CLOSED');
    expect(await db.meeting.count()).toBe(0);
  });

  it('R12: waits for someone who is closing the candidate at the same moment', async () => {
    const response = await duringUncommitted(
      db,
      (tx) => tx.candidate.update({ where: { id: alice.id }, data: { outcome: 'REJECTED' } }),
      () => book({ candidateId: alice.id, ...slot() }),
    );
    expect(response.status).toBe(409);
    expect(errorOf(response).code).toBe('CANDIDATE_CLOSED');
  });

  const aliceAgain = () => ({
    candidate: { name: 'Alice B', email: 'ALICE@example.com', position: 'QA_ENGINEER' },
    ...slot(),
  });

  it('R14: rejects a new candidate with a known email and says who it is', async () => {
    const response = await book(aliceAgain());
    expect(response.status).toBe(409);
    expect(errorOf(response)).toMatchObject({
      code: 'CANDIDATE_EXISTS',
      candidate: {
        id: alice.id,
        name: 'Alice',
        email: 'alice@example.com',
        position: 'SOFTWARE_ENGINEER',
        outcome: 'IN_PROGRESS',
      },
    });
    expect(await db.candidate.count()).toBe(1);
  });

  it('R14: gives the same answer when both are created at the same moment', async () => {
    await db.candidate.deleteMany();
    const response = await duringUncommitted(
      db,
      (tx) => tx.candidate.create({ data: { name: 'Alice', email: 'alice@example.com', position: 'QA_ENGINEER' } }),
      () => book(aliceAgain()),
    );
    expect(response.status).toBe(409);
    expect(errorOf(response)).toMatchObject({ code: 'CANDIDATE_EXISTS', candidate: { name: 'Alice' } });
  });
});

describe('POST /api/meetings: overlaps', () => {
  it('R3: rejects overlapping meetings for the same candidate and names the candidate', async () => {
    await book({ candidateId: alice.id, ...slot(24, 26) }).expect(201);
    const response = await book({ candidateId: alice.id, ...slot(25, 27) });
    expect(response.status).toBe(409);
    expect(errorOf(response)).toEqual({
      code: 'CANDIDATE_OVERLAP',
      message: 'This candidate already has a meeting at this time.',
      details: [{ field: 'startAt', message: 'Alice already has a meeting at this time.' }],
    });
  });

  it('R3: allows back-to-back meetings', async () => {
    await book({ candidateId: alice.id, ...slot(24, 25) }).expect(201);
    await book({ candidateId: alice.id, ...slot(25, 26) }).expect(201);
  });

  it('R8: names only the busy interviewers and leaves no candidate behind', async () => {
    const ploy = await createUser(db, 'Ploy');
    await book({ candidateId: alice.id, ...slot(), interviewerIds: [mia.id, dan.id] }).expect(201);
    const response = await book({
      candidate: { name: 'Bob', email: 'bob@example.com', position: 'QA_ENGINEER' },
      ...slot(),
      interviewerIds: [ploy.id, mia.id, dan.id],
    });
    expect(response.status).toBe(409);
    expect(errorOf(response)).toEqual({
      code: 'INTERVIEWER_OVERLAP',
      message: 'Some interviewers are busy at this time.',
      details: [
        { field: 'startAt', message: 'Dan is busy at this time.' },
        { field: 'startAt', message: 'Mia is busy at this time.' },
      ],
    });
    expect(await db.candidate.count()).toBe(1);
    expect(await db.meetingActivity.count()).toBe(1);
  });

  it('R3 comes before R8 when both are broken', async () => {
    await book({ candidateId: alice.id, ...slot(), interviewerIds: [dan.id] }).expect(201);
    const response = await book({ candidateId: alice.id, ...slot(), interviewerIds: [dan.id] });
    expect(errorOf(response).code).toBe('CANDIDATE_OVERLAP');
  });

  it('R12 comes before R3 when both are broken', async () => {
    const closed = await createCandidate(db, 'Closed', { outcome: 'PASSED' });
    const { startAt, endAt } = slot();
    await createMeeting(db, { candidateId: closed.id, createdById: recruiter.id, startAt, endAt });
    const response = await book({ candidateId: closed.id, ...slot() });
    expect(response.status).toBe(409);
    expect(errorOf(response).code).toBe('CANDIDATE_CLOSED');
  });

  it('R14 comes before R8 when both are broken', async () => {
    const { startAt, endAt } = slot();
    await createMeeting(db, { candidateId: alice.id, createdById: recruiter.id, startAt, endAt, interviewerIds: [dan.id] });
    const newAlice = { name: 'Alice B', email: 'ALICE@example.com', position: 'QA_ENGINEER' };
    const response = await book({ candidate: newAlice, ...slot(), interviewerIds: [dan.id] });
    expect(response.status).toBe(409);
    expect(errorOf(response).code).toBe('CANDIDATE_EXISTS');
    expect(await db.candidate.count()).toBe(1);
  });

  it('R3: lets one of many simultaneous bookings through and answers 409 to the rest', async () => {
    for (let round = 0; round < 3; round++) {
      const times = slot(24 + round * 2);
      const responses = await Promise.all(Array.from({ length: 6 }, () => book({ candidateId: alice.id, ...times })));
      expect(responses.map((response) => response.status).sort()).toEqual([201, 409, 409, 409, 409, 409]);
    }
  });

  it('R8: lets one of many simultaneous bookings through and answers 409 to the rest', async () => {
    const candidates = await Promise.all(Array.from({ length: 6 }, (_, i) => createCandidate(db, `Candidate ${i}`)));
    for (let round = 0; round < 3; round++) {
      const times = slot(24 + round * 2);
      const responses = await Promise.all(
        candidates.map((candidate, i) =>
          book({ candidateId: candidate.id, ...times, interviewerIds: i % 2 ? [dan.id, mia.id] : [mia.id, dan.id] }),
        ),
      );
      expect(responses.map((response) => response.status).sort()).toEqual([201, 409, 409, 409, 409, 409]);
      const rejected = responses.filter((response) => response.status === 409);
      expect(new Set(rejected.map((response) => errorOf(response).code))).toEqual(new Set(['INTERVIEWER_OVERLAP']));
    }
  });
});

describe('GET /api/meetings/:id', () => {
  it('answers 401 without a session and 404 to an unknown or malformed id', async () => {
    const id = '0b9c1c1e-58a8-4b8e-9a55-0f1f3a2b4c5d';
    await request(app).get(`/api/meetings/${id}`).expect(401);
    for (const path of [id, 'nope']) {
      const response = await request(app).get(`/api/meetings/${path}`).set('Cookie', cookieFor(dan));
      expect(response.status).toBe(404);
      expect(errorOf(response)).toEqual({ code: 'NOT_FOUND', message: 'Not found.' });
    }
  });

  it('never returns internal fields', async () => {
    const { startAt, endAt } = slot();
    const meeting = await createMeeting(db, {
      candidateId: alice.id,
      createdById: recruiter.id,
      startAt,
      endAt,
      interviewerIds: [dan.id],
    });
    const response = await request(app).get(`/api/meetings/${meeting.id}`).set('Cookie', cookieFor(dan));
    expect(response.text).not.toMatch(/password|hash|createdById|candidateId/i);
  });
});
