import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { User } from '../../../src/generated/prisma/client.js';
import { cookieFor, createTestApp, createTestDatabaseClient } from '../../helpers/app.js';
import { createCandidate, createMeeting, createUser, resetDatabase, type MeetingOptions } from '../../helpers/database.js';
import { errorOf, fieldsOf } from '../../helpers/http.js';
import { hoursFromNow } from '../../helpers/time.js';

const db = createTestDatabaseClient();
const app = createTestApp(db);

let recruiter: User;
let dan: User;
let nok: User;
let old: User;

beforeEach(async () => {
  await resetDatabase(db);
  recruiter = await createUser(db, 'Rin', { role: 'RECRUITER', email: 'rin@example.com' });
  dan = await createUser(db, 'Dan', { email: 'dan@example.com' });
  nok = await createUser(db, 'Nok', { status: 'PENDING' });
  old = await createUser(db, 'Old', { status: 'DISABLED' });
});
afterAll(() => db.$disconnect());

const get = (query: Record<string, string> = {}, user = recruiter) =>
  request(app).get('/api/interviewers').query(query).set('Cookie', cookieFor(user));
const range = (start: number, end: number) => ({ startAt: hoursFromNow(start), endAt: hoursFromNow(end) });
const busyDan = async (start: number, end: number, options: Partial<MeetingOptions> = {}) =>
  createMeeting(db, {
    candidateId: (await createCandidate(db)).id,
    createdById: recruiter.id,
    interviewerIds: [dan.id],
    ...range(start, end),
    ...options,
  });
const availability = async (query: Record<string, string>) => {
  const { data } = (await get(query).expect(200)).body as { data: { name: string; available: boolean | null }[] };
  return Object.fromEntries(data.map((person) => [person.name, person.available]));
};

describe('GET /api/interviewers', () => {
  it('answers 401 without a session and R7: 403 to an interviewer', async () => {
    await request(app).get('/api/interviewers').expect(401);
    expect(errorOf(await get({ startAt: 'bad' }, dan).expect(403)).code).toBe('FORBIDDEN');
  });

  it('lists active users of every role by name, without availability when no time is sent', async () => {
    const response = await get();
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [
        { id: dan.id, name: 'Dan', email: 'dan@example.com', role: 'INTERVIEWER', available: null },
        { id: recruiter.id, name: 'Rin', email: 'rin@example.com', role: 'RECRUITER', available: null },
      ],
    });
  });

  it('marks people who have a meeting at that time as busy', async () => {
    await busyDan(24, 26);
    expect(await availability(range(25, 27))).toEqual({ Dan: false, Rin: true });
    expect(await availability(range(23, 28))).toEqual({ Dan: false, Rin: true });
    expect(await availability(range(26, 27))).toEqual({ Dan: true, Rin: true });
    expect(await availability(range(23, 24))).toEqual({ Dan: true, Rin: true });
  });

  it('ignores cancelled meetings and the meeting that is being edited', async () => {
    await busyDan(24, 25, { status: 'CANCELLED' });
    const { id } = await busyDan(30, 31);
    expect(await availability(range(24, 25))).toMatchObject({ Dan: true });
    expect(await availability({ ...range(30, 31), excludeMeetingId: id })).toMatchObject({ Dan: true });
    expect(await availability(range(30, 31))).toMatchObject({ Dan: false });
  });

  it.each<[string, Record<string, string>, string[]]>([
    ['only a start', { startAt: hoursFromNow(1) }, ['endAt']],
    ['only an end', { endAt: hoursFromNow(1) }, ['startAt']],
    ['an end before the start', range(2, 1), ['endAt']],
    ['an end equal to the start', range(2, 2), ['endAt']],
    ['a time without an offset', { startAt: '2099-01-01T10:00:00', endAt: '2099-01-01T11:00:00Z' }, ['startAt']],
    ['a malformed meeting id', { excludeMeetingId: 'nope' }, ['excludeMeetingId']],
  ])('rejects %s', async (_case, query, fields) => {
    const response = await get(query);
    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(fields);
  });
});

const toResponse = ({ id, name, email, role, status, createdAt }: User) => ({
  id,
  name,
  email,
  role,
  status,
  createdAt: createdAt.toISOString(),
});

describe('GET /api/users', () => {
  const list = (user: User) => request(app).get('/api/users').set('Cookie', cookieFor(user));

  it('answers 401 without a session and R7: 403 to an interviewer', async () => {
    await request(app).get('/api/users').expect(401);
    expect(errorOf(await list(dan).expect(403)).code).toBe('FORBIDDEN');
  });

  it('lists accounts of every status, oldest first, with nothing but the documented fields', async () => {
    const oldestFirst = await Promise.all(
      [old, nok, recruiter, dan].map(({ id }, index) =>
        db.user.update({ where: { id }, data: { createdAt: new Date(Date.UTC(2020, 0, 1 + index)) } }),
      ),
    );
    const response = await list(recruiter);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: oldestFirst.map(toResponse) });
  });

  it('orders accounts of the same moment by id', async () => {
    await db.user.updateMany({ data: { createdAt: new Date('2020-01-01T00:00:00Z') } });
    const { data } = (await list(recruiter).expect(200)).body as { data: { id: string }[] };
    expect(data.map(({ id }) => id)).toEqual([recruiter, dan, nok, old].map(({ id }) => id).sort());
  });
});

describe('PATCH /api/users/:id', () => {
  const patch = (id: string, body: object, user = recruiter) =>
    request(app).patch(`/api/users/${id}`).set('Cookie', cookieFor(user)).send(body);
  const statusOf = async ({ id }: User) => (await db.user.findUniqueOrThrow({ where: { id } })).status;

  it('approves a request, after which the person can use the app', async () => {
    const session = async () => {
      const response = await request(app).get('/api/auth/me').set('Cookie', cookieFor(nok)).expect(200);
      return (response.body as { user: { id: string } | null }).user;
    };
    expect(await session()).toBeNull();

    const response = await patch(nok.id, { status: 'ACTIVE' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...toResponse(nok), status: 'ACTIVE' });
    expect((await session())?.id).toBe(nok.id);
  });

  it.each(['PENDING', 'ACTIVE'] as const)('rejects or disables a %s account and enables it again', async (status) => {
    const user = await createUser(db, 'Ploy', { status });
    expect((await patch(user.id, { status: 'DISABLED' }).expect(200)).body).toMatchObject({ status: 'DISABLED' });
    expect(await statusOf(user)).toBe('DISABLED');
    expect((await patch(user.id, { status: 'ACTIVE' }).expect(200)).body).toMatchObject({ status: 'ACTIVE' });
    expect(await statusOf(user)).toBe('ACTIVE');
  });

  it('R10: a disabled account loses access on its next request', async () => {
    const meetings = () => request(app).get('/api/meetings').set('Cookie', cookieFor(dan));
    await meetings().expect(200);
    await patch(dan.id, { status: 'DISABLED' }).expect(200);
    await meetings().expect(401);
  });

  it('R7: a new role takes effect on the next request, in both directions', async () => {
    const users = () => request(app).get('/api/users').set('Cookie', cookieFor(dan));
    expect((await patch(dan.id, { role: 'RECRUITER' }).expect(200)).body).toEqual({
      ...toResponse(dan),
      role: 'RECRUITER',
    });
    await users().expect(200);
    await patch(dan.id, { role: 'INTERVIEWER' }).expect(200);
    await users().expect(403);
  });

  it('changes the role and the status together, and nobody else', async () => {
    const response = await patch(nok.id, { role: 'RECRUITER', status: 'ACTIVE' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...toResponse(nok), role: 'RECRUITER', status: 'ACTIVE' });
    expect(await db.user.findMany({ where: { id: { not: nok.id } }, orderBy: { name: 'asc' } })).toEqual([
      dan,
      old,
      recruiter,
    ]);
  });

  it.each([
    ['the role', { role: 'INTERVIEWER' }],
    ['the status', { status: 'DISABLED' }],
    ['both', { role: 'INTERVIEWER', status: 'DISABLED' }],
  ])('R11: nobody can change %s of their own account', async (_case, body) => {
    // The same id in upper case is still the same account.
    for (const id of [recruiter.id, recruiter.id.toUpperCase()]) {
      const response = await patch(id, body);
      expect(response.status).toBe(409);
      expect(errorOf(response).code).toBe('CANNOT_CHANGE_SELF');
    }
    expect(await db.user.findUnique({ where: { id: recruiter.id } })).toEqual(recruiter);
  });

  it('answers 401 without a session and R7: 403 to an interviewer, even for an unknown id', async () => {
    await request(app).patch(`/api/users/${nok.id}`).send({ status: 'ACTIVE' }).expect(401);
    for (const id of [nok.id, randomUUID()]) {
      expect(errorOf(await patch(id, {}, dan).expect(403)).code).toBe('FORBIDDEN');
    }
    expect(await statusOf(nok)).toBe('PENDING');
  });

  it('answers 404 to an unknown or malformed id, even with a broken body', async () => {
    for (const id of [randomUUID(), 'nope']) {
      expect(errorOf(await patch(id, { status: 'ACTIVE' }).expect(404)).code).toBe('NOT_FOUND');
      await patch(id, {}).expect(404);
      await request(app)
        .patch(`/api/users/${id}`)
        .set('Cookie', cookieFor(recruiter))
        .type('json')
        .send('{')
        .expect(404);
    }
  });

  it.each<[string, object, string[]]>([
    ['nothing to change', {}, ['']],
    ['an unknown role', { role: 'ADMIN' }, ['role']],
    ['a return to PENDING', { status: 'PENDING' }, ['status']],
    ['null', { role: null }, ['role']],
    ['another field', { status: 'ACTIVE', email: 'new@example.com' }, ['email']],
    ['a password', { passwordHash: 'x' }, ['passwordHash']],
  ])('answers 400 to %s, before R11', async (_case, body, fields) => {
    for (const { id } of [nok, recruiter]) {
      const response = await patch(id, body);
      expect(response.status).toBe(400);
      expect(fieldsOf(response)).toEqual(fields);
    }
    expect(await statusOf(nok)).toBe('PENDING');
  });
});
