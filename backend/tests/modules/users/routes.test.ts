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

beforeEach(async () => {
  await resetDatabase(db);
  recruiter = await createUser(db, 'Rin', { role: 'RECRUITER', email: 'rin@example.com' });
  dan = await createUser(db, 'Dan', { email: 'dan@example.com' });
  await createUser(db, 'Nok', { status: 'PENDING' });
  await createUser(db, 'Old', { status: 'DISABLED' });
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
