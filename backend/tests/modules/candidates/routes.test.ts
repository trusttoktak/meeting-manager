import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Candidate, User } from '../../../src/generated/prisma/client.js';
import { cookieFor, createTestApp, createTestDatabaseClient } from '../../helpers/app.js';
import {
  createCandidate,
  createMeeting,
  createUser,
  duringUncommitted,
  queuedOnCandidate,
  resetDatabase,
  type MeetingOptions,
} from '../../helpers/database.js';
import { errorOf, fieldsOf } from '../../helpers/http.js';
import { hoursFromNow } from '../../helpers/time.js';

const db = createTestDatabaseClient();
const app = createTestApp(db);
const UNKNOWN_ID = '0b9c1c1e-58a8-4b8e-9a55-0f1f3a2b4c5d';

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

const call = (method: 'get' | 'patch' | 'put', path: string, user: User = dan) =>
  request(app)[method](`/api/candidates${path}`).set('Cookie', cookieFor(user));
const addMeeting = (start: number, end = start + 1, options: Partial<MeetingOptions> = {}) =>
  createMeeting(db, {
    candidateId: alice.id,
    createdById: recruiter.id,
    startAt: hoursFromNow(start),
    endAt: hoursFromNow(end),
    ...options,
  });

describe('GET /api/candidates', () => {
  const search = (q?: string) => call('get', '').query(q === undefined ? {} : { q });
  const names = async (q?: string) =>
    ((await search(q).expect(200)).body as { data: { name: string }[] }).data.map((candidate) => candidate.name);

  it('answers 401 without a session', async () => {
    await request(app).get('/api/candidates').expect(401);
  });

  it('returns candidates with every outcome by name, and nothing internal', async () => {
    const bob = await createCandidate(db, 'Bob', { email: 'bob@example.com', outcome: 'REJECTED' });
    const aaron = await createCandidate(db, 'Aaron', { email: 'zed@example.com', position: 'QA_ENGINEER' });
    const response = await search();
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [
        { id: aaron.id, name: 'Aaron', email: 'zed@example.com', position: 'QA_ENGINEER', outcome: 'IN_PROGRESS' },
        {
          id: alice.id,
          name: 'Alice',
          email: 'alice@example.com',
          position: 'SOFTWARE_ENGINEER',
          outcome: 'IN_PROGRESS',
        },
        { id: bob.id, name: 'Bob', email: 'bob@example.com', position: 'SOFTWARE_ENGINEER', outcome: 'REJECTED' },
      ],
    });
  });

  it('searches the name and the email, ignoring case, and takes % and _ literally', async () => {
    await createCandidate(db, 'Bob', { email: 'bob_by@sample.org' });
    expect(await names(' ALI ')).toEqual(['Alice']);
    expect(await names('SAMPLE')).toEqual(['Bob']);
    expect(await names('_')).toEqual(['Bob']);
    expect(await names('%')).toEqual([]);
    expect(await names('')).toEqual(['Alice', 'Bob']);
  });

  it('returns at most 10, the first ones by name', async () => {
    for (const digit of [9, 3, 7, 1, 5, 0, 8, 2, 6, 4]) await createCandidate(db, `A${digit}`);
    expect(await names()).toEqual(['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9']);
  });

  it.each([
    ['that is too long', 'x'.repeat(255)],
    ['with a NUL character', 'a\u0000'],
  ])('rejects a search text %s', async (_case, q) => {
    const response = await search(q);
    expect(response.status).toBe(400);
    expect(errorOf(response).code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual(['q']);
  });
});

describe('GET /api/candidates/:id', () => {
  it('answers 401 without a session and 404 to an unknown or malformed id', async () => {
    await request(app).get(`/api/candidates/${alice.id}`).expect(401);
    for (const id of [UNKNOWN_ID, 'nope']) {
      expect(errorOf(await call('get', `/${id}`).expect(404)).code).toBe('NOT_FOUND');
    }
  });

  it('returns empty lists for a candidate without meetings', async () => {
    const response = await call('get', `/${alice.id}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: alice.id,
      name: 'Alice',
      email: 'alice@example.com',
      position: 'SOFTWARE_ENGINEER',
      outcome: 'IN_PROGRESS',
      notes: [],
      upcomingMeetings: [],
      history: [],
    });
  });

  it('returns each meeting like GET /meetings/:id, with its feedback newest first', async () => {
    const past = await addMeeting(-3, -2, { interviewerIds: [mia.id, dan.id], description: 'Bring a laptop' });
    const older = await db.feedback.create({
      data: { meetingId: past.id, authorId: dan.id, rating: 4, comment: 'Good', createdAt: hoursFromNow(-2) },
    });
    const newer = await db.feedback.create({
      data: { meetingId: past.id, authorId: recruiter.id, rating: 5, comment: 'Great', createdAt: hoursFromNow(-1) },
    });
    const next = await addMeeting(24);

    const response = await call('get', `/${alice.id}`);
    const meeting = async (id: string) =>
      (await request(app).get(`/api/meetings/${id}`).set('Cookie', cookieFor(dan))).body as object;
    expect(response.body).toMatchObject({
      upcomingMeetings: [{ id: next.id }],
      history: [{ id: past.id }],
    });
    const { upcomingMeetings, history } = response.body as { upcomingMeetings: object[]; history: object[] };
    expect(upcomingMeetings).toEqual([{ ...(await meeting(next.id)), feedback: [] }]);
    expect(history).toEqual([
      {
        ...(await meeting(past.id)),
        feedback: [
          {
            id: newer.id,
            rating: 5,
            comment: 'Great',
            author: { id: recruiter.id, name: 'Rin' },
            createdAt: hoursFromNow(-1),
          },
          { id: older.id, rating: 4, comment: 'Good', author: { id: dan.id, name: 'Dan' }, createdAt: hoursFromNow(-2) },
        ],
      },
    ]);
  });

  it('splits and orders the meetings like the two views of GET /meetings, only for this candidate', async () => {
    const bob = await createCandidate(db, 'Bob');
    await addMeeting(24, 25, { candidateId: bob.id, title: 'of Bob' });
    await addMeeting(48, 49, { title: 'later' });
    await addMeeting(24, 25, { title: 'soon' });
    await addMeeting(-1, 1, { title: 'running' });
    await addMeeting(-9, -8, { title: 'ended earlier' });
    await addMeeting(-5, -4, { title: 'ended' });
    await addMeeting(30, 31, { title: 'cancelled', status: 'CANCELLED' });
    const body = (await call('get', `/${alice.id}`)).body as Record<'upcomingMeetings' | 'history', { title: string }[]>;
    expect(body.upcomingMeetings.map(({ title }) => title)).toEqual(['running', 'soon', 'later']);
    expect(body.history.map(({ title }) => title)).toEqual(['cancelled', 'ended', 'ended earlier']);
  });

  it('shows a meeting that is cancelled while the lists are being read in only one of them', async () => {
    const meeting = await addMeeting(24);
    const response = await duringUncommitted(
      db,
      async (tx) => {
        await tx.meeting.update({ where: { id: meeting.id }, data: { status: 'CANCELLED' } });
        // Stops the request after it has read the upcoming meetings, when it loads their feedback.
        await tx.$executeRaw`LOCK TABLE feedback IN ACCESS EXCLUSIVE MODE`;
      },
      () => call('get', `/${alice.id}`),
    );
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ upcomingMeetings: [{ id: meeting.id, status: 'PENDING' }], history: [] });
  });

  it('returns the notes of everyone, latest edit first', async () => {
    const note = (authorId: string, body: string, updatedAt: string) =>
      db.candidateNote.create({ data: { candidateId: alice.id, authorId, body, updatedAt } });
    await note(dan.id, 'From Dan', hoursFromNow(-5));
    await note(recruiter.id, 'From Rin', hoursFromNow(-1));
    await note(mia.id, 'From Mia', hoursFromNow(-3));
    expect((await call('get', `/${alice.id}`)).body).toMatchObject({
      notes: [
        { author: { id: recruiter.id, name: 'Rin' }, body: 'From Rin', updatedAt: hoursFromNow(-1) },
        { author: { id: mia.id, name: 'Mia' }, body: 'From Mia', updatedAt: hoursFromNow(-3) },
        { author: { id: dan.id, name: 'Dan' }, body: 'From Dan', updatedAt: hoursFromNow(-5) },
      ],
    });
  });

  it('never returns internal fields', async () => {
    await addMeeting(24, 25, { interviewerIds: [dan.id] });
    await db.candidateNote.create({ data: { candidateId: alice.id, authorId: dan.id, body: 'Note' } });
    const { text } = await call('get', `/${alice.id}`).expect(200);
    expect(text).not.toMatch(/password|hash|createdById|candidateId|authorId/i);
  });
});

describe('every change to a candidate', () => {
  const requests = (id: string) =>
    [
      ['patch', `/${id}`],
      ['put', `/${id}/notes`],
      ['put', `/${id}/outcome`],
    ] as const;

  it('answers 401 without a session', async () => {
    for (const [method, path] of requests(alice.id)) await request(app)[method](`/api/candidates${path}`).expect(401);
  });

  it('answers 404 to an unknown or malformed id, before looking at the body', async () => {
    for (const id of [UNKNOWN_ID, 'nope']) {
      for (const [method, path] of requests(id)) {
        const response = await call(method, path, recruiter).set('Content-Type', 'application/json').send('{broken');
        expect(response.status, `${method} ${path}`).toBe(404);
        expect(errorOf(response).code).toBe('NOT_FOUND');
      }
    }
  });
});

describe('PATCH /api/candidates/:id', () => {
  const patch = (body: object, user = recruiter) => call('patch', `/${alice.id}`, user).send(body);

  it('R7: answers 403 to an interviewer, even for a candidate that does not exist', async () => {
    for (const id of [alice.id, UNKNOWN_ID]) {
      const response = await call('patch', `/${id}`).send({ name: 'Eve' });
      expect(response.status).toBe(403);
      expect(errorOf(response).code).toBe('FORBIDDEN');
    }
    expect((await db.candidate.findUniqueOrThrow({ where: { id: alice.id } })).name).toBe('Alice');
  });

  it('changes every field, returns the whole candidate and keeps the titles of the meetings', async () => {
    const meeting = await addMeeting(24, 25, { title: 'Alice – Software Engineer' });
    const response = await patch({ name: ' Alicia ', email: ' ALICIA@Example.com ', position: 'QA_ENGINEER' });
    expect(response.status).toBe(200);
    const changed = { id: alice.id, name: 'Alicia', email: 'alicia@example.com', position: 'QA_ENGINEER' };
    expect(response.body).toMatchObject({
      ...changed,
      outcome: 'IN_PROGRESS',
      notes: [],
      upcomingMeetings: [{ id: meeting.id, title: 'Alice – Software Engineer', candidate: changed }],
      history: [],
    });
    expect((await call('get', `/${alice.id}`)).body).toEqual(response.body);
  });

  it.each([
    ['name', 'Alicia'],
    ['email', 'alicia@example.com'],
    ['position', 'QA_ENGINEER'],
  ])('changes only the %s', async (field, value) => {
    await patch({ [field]: value }).expect(200);
    const { id, name, email, position, outcome } = alice;
    expect(await db.candidate.findUniqueOrThrow({ where: { id } })).toMatchObject({
      name,
      email,
      position,
      outcome,
      [field]: value,
    });
  });

  it('also changes a candidate with a closed outcome', async () => {
    await db.candidate.update({ where: { id: alice.id }, data: { outcome: 'PASSED' } });
    expect((await patch({ name: 'Alicia' }).expect(200)).body).toMatchObject({ name: 'Alicia', outcome: 'PASSED' });
  });

  it.each([
    ['an empty body', {}, ['']],
    ['an empty name', { name: ' ' }, ['name']],
    ['a long name', { name: 'x'.repeat(101) }, ['name']],
    ['a broken email', { email: 'nope' }, ['email']],
    ['an unknown position', { position: 'CEO' }, ['position']],
    ['an outcome, which has its own endpoint', { outcome: 'PASSED' }, ['outcome']],
  ])('rejects %s', async (_case, body, fields) => {
    const response = await patch(body);
    expect(response.status).toBe(400);
    expect(errorOf(response).code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual(fields);
  });

  it('R14: rejects the email of another candidate in any case and says who it is, but accepts its own', async () => {
    const bob = await createCandidate(db, 'Bob', { email: 'bob@example.com', outcome: 'PASSED' });
    const response = await patch({ name: 'Alicia', email: 'BOB@example.com' });
    expect(response.status).toBe(409);
    expect(errorOf(response)).toMatchObject({
      code: 'CANDIDATE_EXISTS',
      candidate: { id: bob.id, name: 'Bob', email: 'bob@example.com', position: 'SOFTWARE_ENGINEER', outcome: 'PASSED' },
    });
    expect((await db.candidate.findUniqueOrThrow({ where: { id: alice.id } })).name).toBe('Alice');
    await patch({ name: 'Alicia', email: 'ALICE@example.com' }).expect(200);
  });

  it('R14: gives the same answer when someone takes the email at the same moment', async () => {
    const response = await duringUncommitted(
      db,
      (tx) => tx.candidate.create({ data: { name: 'Bob', email: 'bob@example.com', position: 'QA_ENGINEER' } }),
      () => patch({ email: 'bob@example.com' }),
    );
    expect(response.status).toBe(409);
    expect(errorOf(response)).toMatchObject({ code: 'CANDIDATE_EXISTS', candidate: { name: 'Bob' } });
  });
});

describe('PUT /api/candidates/:id/notes', () => {
  const save = (body: object, user = dan) => call('put', `/${alice.id}/notes`, user).send(body);
  const storedNotes = () =>
    db.candidateNote.findMany({ select: { authorId: true, body: true }, orderBy: { body: 'asc' } });

  it('saves one note per person, replaces only their own and returns the whole candidate', async () => {
    await save({ body: 'From Rin' }, recruiter).expect(200);
    await save({ body: 'First version' }).expect(200);
    const response = await save({ body: ' From Dan ' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: alice.id,
      notes: [
        { author: { id: dan.id, name: 'Dan' }, body: 'From Dan' },
        { author: { id: recruiter.id, name: 'Rin' }, body: 'From Rin' },
      ],
      upcomingMeetings: [],
      history: [],
    });
    expect(await storedNotes()).toEqual([
      { authorId: dan.id, body: 'From Dan' },
      { authorId: recruiter.id, body: 'From Rin' },
    ]);
  });

  it('moves an edited note to the front', async () => {
    const old = { candidateId: alice.id, authorId: dan.id, body: 'Old', updatedAt: hoursFromNow(-5) };
    await db.candidateNote.create({ data: old });
    await db.candidateNote.create({
      data: { ...old, authorId: mia.id, body: 'From Mia', updatedAt: hoursFromNow(-1) },
    });
    const { notes } = (await save({ body: 'New' })).body as { notes: { body: string; updatedAt: string }[] };
    expect(notes.map(({ body }) => body)).toEqual(['New', 'From Mia']);
    expect(notes[0]?.updatedAt).not.toBe(old.updatedAt);
  });

  it.each(['', '  \n '])('deletes only their own note with the empty body %j, also when there is none', async (body) => {
    await save({ body: 'From Rin' }, recruiter).expect(200);
    await save({ body: 'From Dan' }).expect(200);
    for (let i = 0; i < 2; i++) {
      expect((await save({ body }).expect(200)).body).toMatchObject({ notes: [{ body: 'From Rin' }] });
    }
    expect(await storedNotes()).toEqual([{ authorId: recruiter.id, body: 'From Rin' }]);
  });

  it('keeps one note when the same person saves twice at the same moment', async () => {
    const responses = await Promise.all(['a', 'b', 'c', 'd'].map((body) => save({ body })));
    expect(responses.map(({ status }) => status)).toEqual([200, 200, 200, 200]);
    expect(await storedNotes()).toHaveLength(1);
  });

  it.each([
    ['no body field', {}, ['body']],
    ['null', { body: null }, ['body']],
    ['a long note', { body: 'x'.repeat(5001) }, ['body']],
    ['a NUL character', { body: 'a\u0000' }, ['body']],
    ['the id of another author', { body: 'x', authorId: UNKNOWN_ID }, ['authorId']],
  ])('rejects %s', async (_case, body, fields) => {
    const response = await save(body);
    expect(response.status).toBe(400);
    expect(errorOf(response).code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual(fields);
  });
});

describe('PUT /api/candidates/:id/outcome', () => {
  const setOutcome = (outcome: unknown, user = recruiter) => call('put', `/${alice.id}/outcome`, user).send({ outcome });
  const storedOutcome = async () => (await db.candidate.findUniqueOrThrow({ where: { id: alice.id } })).outcome;
  const book = (start = 24) =>
    request(app)
      .post('/api/meetings')
      .set('Cookie', cookieFor(recruiter))
      .send({ candidateId: alice.id, startAt: hoursFromNow(start), endAt: hoursFromNow(start + 1), type: 'ONSITE' });

  it('R7: answers 403 to an interviewer, even for a candidate that does not exist', async () => {
    for (const id of [alice.id, UNKNOWN_ID]) {
      const response = await call('put', `/${id}/outcome`).send({ outcome: 'PASSED' });
      expect(response.status).toBe(403);
      expect(errorOf(response).code).toBe('FORBIDDEN');
    }
    expect(await storedOutcome()).toBe('IN_PROGRESS');
  });

  it('closes, changes and reopens, and returns the whole candidate', async () => {
    const past = await addMeeting(-5);
    const bob = await createCandidate(db, 'Bob');
    for (const outcome of ['PASSED', 'REJECTED', 'IN_PROGRESS'] as const) {
      const response = await setOutcome(outcome);
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: alice.id,
        name: 'Alice',
        email: 'alice@example.com',
        position: 'SOFTWARE_ENGINEER',
        outcome,
        notes: [],
        upcomingMeetings: [],
        history: [{ id: past.id, candidate: { outcome } }],
      });
      expect((await call('get', `/${alice.id}`)).body).toEqual(response.body);
      expect(await storedOutcome()).toBe(outcome);
    }
    expect(await db.candidate.findUnique({ where: { id: bob.id } })).toEqual(bob);
  });

  it('R12: a closed candidate cannot be booked until someone reopens them', async () => {
    await setOutcome('REJECTED').expect(200);
    expect(errorOf(await book().expect(409)).code).toBe('CANDIDATE_CLOSED');
    await setOutcome('IN_PROGRESS').expect(200);
    await book().expect(201);
  });

  it.each([
    ['a pending meeting', 24, 'PENDING'],
    ['a confirmed meeting', 24, 'CONFIRMED'],
    ['a meeting that is going on right now', -0.5, 'CONFIRMED'],
  ] as const)('R13: cannot close a candidate with %s', async (_case, start, status) => {
    await addMeeting(start, start + 1, { status });
    for (const outcome of ['PASSED', 'REJECTED']) {
      const response = await setOutcome(outcome);
      expect(response.status).toBe(409);
      expect(errorOf(response).code).toBe('CANDIDATE_HAS_UPCOMING');
    }
    expect(await storedOutcome()).toBe('IN_PROGRESS');
  });

  it('R13: ignores meetings that ended or were cancelled, and those of other candidates', async () => {
    await addMeeting(-2, -1, { status: 'CONFIRMED' });
    await addMeeting(24, 25, { status: 'CANCELLED' });
    await addMeeting(24, 25, { candidateId: (await createCandidate(db, 'Bob')).id });
    await setOutcome('PASSED').expect(200);
  });

  it('R13: never stops someone from reopening a candidate', async () => {
    await db.candidate.update({ where: { id: alice.id }, data: { outcome: 'PASSED' } });
    await addMeeting(24);
    await setOutcome('IN_PROGRESS').expect(200);
    expect(await storedOutcome()).toBe('IN_PROGRESS');
  });

  it.each([
    ['no outcome', {}, ['outcome']],
    ['null', { outcome: null }, ['outcome']],
    ['an unknown outcome', { outcome: 'HIRED' }, ['outcome']],
    ['another field', { outcome: 'PASSED', name: 'Eve' }, ['name']],
  ])('rejects %s, before R13', async (_case, body, fields) => {
    await addMeeting(24);
    const response = await call('put', `/${alice.id}/outcome`, recruiter).send(body);
    expect(response.status).toBe(400);
    expect(errorOf(response).code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual(fields);
  });

  describe('at the same moment as a booking', () => {
    const close = () => setOutcome('PASSED');
    const create = () => Promise.resolve(book());
    const reschedule = async () => {
      const { id } = await db.meeting.findFirstOrThrow();
      return request(app)
        .patch(`/api/meetings/${id}`)
        .set('Cookie', cookieFor(recruiter))
        .send({ startAt: hoursFromNow(24), endAt: hoursFromNow(25) });
    };
    const upcoming = () => db.meeting.count({ where: { endAt: { gt: new Date() } } });
    // A meeting that ended can still be moved to a new time, which makes it upcoming again.
    beforeEach(() => addMeeting(-5));

    it.each([
      ['a new meeting', create, 201],
      ['a meeting that moves', reschedule, 200],
    ])('R13: %s first means that the candidate stays open', async (_case, action, status) => {
      const [booked, closed] = await queuedOnCandidate(db, alice.id, [action, close]);
      expect(booked?.status).toBe(status);
      expect(closed?.status).toBe(409);
      expect(closed && errorOf(closed).code).toBe('CANDIDATE_HAS_UPCOMING');
      expect(await storedOutcome()).toBe('IN_PROGRESS');
      expect(await upcoming()).toBe(1);
    });

    it.each([
      ['a new meeting', create],
      ['a meeting that moves', reschedule],
    ])('R12: closing first means that %s is rejected', async (_case, action) => {
      const [closed, booked] = await queuedOnCandidate(db, alice.id, [close, action]);
      expect(closed?.status).toBe(200);
      expect(booked?.status).toBe(409);
      expect(booked && errorOf(booked).code).toBe('CANDIDATE_CLOSED');
      expect(await storedOutcome()).toBe('PASSED');
      expect(await upcoming()).toBe(0);
    });
  });
});
