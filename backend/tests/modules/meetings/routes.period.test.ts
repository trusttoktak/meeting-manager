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
  recruiter = await createUser(db, 'Rin', { role: 'RECRUITER' });
  dan = await createUser(db, 'Dan');
});
afterAll(() => db.$disconnect());

const add = async (title: string, start: number, end: number, options: Partial<MeetingOptions> = {}) =>
  createMeeting(db, {
    candidateId: (await createCandidate(db)).id,
    createdById: recruiter.id,
    startAt: hoursFromNow(start),
    endAt: hoursFromNow(end),
    title,
    interviewerIds: [dan.id],
    ...options,
  });
const get = (query: Record<string, string>, user = dan) =>
  request(app).get('/api/calendar').query(query).set('Cookie', cookieFor(user));
const period = (from: number, to: number) => ({ from: hoursFromNow(from), to: hoursFromNow(to) });
const titlesOf = (response: request.Response) =>
  (response.body as { data: { title: string }[] }).data.map(({ title }) => title);

describe('GET /api/calendar', () => {
  it('answers 401 without a session', async () => {
    await request(app).get('/api/calendar').query(period(0, 24)).expect(401);
  });

  it('returns full meetings without pages', async () => {
    const meeting = await add('Round 1', 24, 25);
    const single = await request(app).get(`/api/meetings/${meeting.id}`).set('Cookie', cookieFor(dan)).expect(200);
    expect((await get(period(0, 48)).expect(200)).body).toEqual({ data: [single.body] });
  });

  it('answers with an empty list when there is nothing', async () => {
    expect((await get(period(0, 48)).expect(200)).body).toEqual({ data: [] });
  });

  it.each([
    ['ends when the period starts', 22, 24, false],
    ['crosses the start', 23, 25, true],
    ['fills the period exactly', 24, 48, true],
    ['is longer than the period', 23, 49, true],
    ['crosses the end', 47, 49, true],
    ['starts when the period ends', 48, 49, false],
  ])('a meeting that %s', async (_case, start, end, isIncluded) => {
    await add('Round 1', start, end);
    expect(titlesOf(await get(period(24, 48)).expect(200))).toEqual(isIncluded ? ['Round 1'] : []);
  });

  it('orders by start and includes meetings that ended, but not cancelled ones', async () => {
    await add('tomorrow', 24, 25, { status: 'CONFIRMED' });
    await add('ended', -30, -29);
    await add('cancelled', 5, 6, { status: 'CANCELLED' });
    await add('running', -1, 1);
    await add('next week', 168, 169);
    await add('ended long ago', -200, -199, { status: 'CONFIRMED' });
    expect(titlesOf(await get(period(-240, 240)).expect(200))).toEqual([
      'ended long ago',
      'ended',
      'running',
      'tomorrow',
      'next week',
    ]);
  });

  it('shows every role only the meetings that they interview', async () => {
    await add('Dan only', 24, 25);
    await add('both', 26, 27, { interviewerIds: [dan.id, recruiter.id] });
    await add('Rin only', 28, 29, { interviewerIds: [recruiter.id] });
    await add('nobody', 30, 31, { interviewerIds: [] });
    expect(titlesOf(await get(period(0, 48), dan).expect(200))).toEqual(['Dan only', 'both']);
    expect(titlesOf(await get(period(0, 48), recruiter).expect(200))).toEqual(['both', 'Rin only']);
  });

  it('returns everything in the period, however many there are', async () => {
    for (let i = 0; i < 60; i++) await add(`M${i}`, i, i + 1);
    expect(titlesOf(await get(period(0, 60)).expect(200))).toEqual(Array.from({ length: 60 }, (_, i) => `M${i}`));
  });

  it('accepts exactly 45 days, also with an offset, and nothing longer', async () => {
    await add('first', 0, 1);
    await add('last', 45 * 24 - 1, 45 * 24);
    const query = { from: '2027-01-01T00:00:00+07:00', to: '2027-02-14T17:00:00.000Z' };
    await get(query).expect(200);
    expect(titlesOf(await get(period(0, 45 * 24)).expect(200))).toEqual(['first', 'last']);

    const response = await get({ ...query, to: '2027-02-14T17:00:00.001Z' });
    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['to']);
  });

  const from = '2027-01-01T00:00:00.000Z';
  const to = '2027-02-01T00:00:00.000Z';
  it.each<[string, Record<string, string>, string[]]>([
    ['nothing', {}, ['from', 'to']],
    ['no from', { to }, ['from']],
    ['no to', { from }, ['to']],
    ['an empty from', { from: '', to }, ['from']],
    ['a date without a time', { from: '2027-01-01', to }, ['from']],
    ['a time without a zone', { from, to: '2027-02-01T00:00:00' }, ['to']],
    ['an empty period', { from, to: from }, ['to']],
    ['an end before the start', { from: to, to: from }, ['to']],
  ])('rejects %s', async (_case, query, fields) => {
    const response = await get(query);
    expect(response.status).toBe(400);
    expect(errorOf(response).code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual(fields);
  });
});
