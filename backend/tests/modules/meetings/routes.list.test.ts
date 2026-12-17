import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Candidate, User } from '../../../src/generated/prisma/client.js';
import { createPrismaClient } from '../../../src/lib/prisma.js';
import { cookieFor, createTestApp, createTestDatabaseClient } from '../../helpers/app.js';
import { createCandidate, createMeeting, createUser, resetDatabase, type MeetingOptions } from '../../helpers/database.js';
import { errorOf, fieldsOf } from '../../helpers/http.js';
import { getTestDatabaseUrl } from '../../helpers/test-database-url.js';
import { hoursFromNow } from '../../helpers/time.js';

const db = createTestDatabaseClient();
const app = createTestApp(db);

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

const add = (title: string, start: number, end = start + 1, options: Partial<MeetingOptions> = {}) =>
  createMeeting(db, {
    candidateId: alice.id,
    createdById: recruiter.id,
    startAt: hoursFromNow(start),
    endAt: hoursFromNow(end),
    title,
    ...options,
  });
const list = (query: Record<string, string | number> = {}, user = dan) =>
  request(app).get('/api/meetings').query(query).set('Cookie', cookieFor(user));

interface ListBody {
  data: { title: string }[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}
const bodyOf = (response: request.Response) => response.body as ListBody;
const titles = async (query: Record<string, string | number>, user?: User) =>
  bodyOf(await list(query, user).expect(200)).data.map((meeting) => meeting.title);

describe('GET /api/meetings', () => {
  it('answers 401 without a session', async () => {
    await request(app).get('/api/meetings').expect(401);
  });

  it('returns full meetings with the default page', async () => {
    const meeting = await add('Round 1', 24, 25, { interviewerIds: [dan.id] });
    const response = await list();
    expect(response.status).toBe(200);
    const single = await request(app).get(`/api/meetings/${meeting.id}`).set('Cookie', cookieFor(dan));
    expect(response.body).toEqual({
      data: [single.body],
      pagination: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
    });
  });

  it('splits upcoming (soonest first) and history (latest first)', async () => {
    await add('later', 48);
    await add('soon', 24);
    await add('running', -1, 1);
    await add('ended', -5);
    await add('ended earlier', -9);
    await add('cancelled', 30, 31, { status: 'CANCELLED' });
    expect(await titles({})).toEqual(['running', 'soon', 'later']);
    expect(await titles({ view: 'upcoming' })).toEqual(['running', 'soon', 'later']);
    expect(await titles({ view: 'history' })).toEqual(['cancelled', 'ended', 'ended earlier']);
  });

  it('filters by status', async () => {
    await add('pending', 24);
    await add('confirmed', 26, 27, { status: 'CONFIRMED' });
    await add('cancelled', 28, 29, { status: 'CANCELLED' });
    await add('ended', -5);
    expect(await titles({ status: 'CONFIRMED' })).toEqual(['confirmed']);
    expect(await titles({ status: 'CANCELLED' })).toEqual([]);
    expect(await titles({ view: 'history', status: 'CANCELLED' })).toEqual(['cancelled']);
    expect(await titles({ view: 'history', status: 'PENDING' })).toEqual(['ended']);
  });

  it('searches the candidate name and the title, ignoring case, and takes % and _ literally', async () => {
    const bob = await createCandidate(db, 'Bob_by');
    await add('System design', 24);
    await add('100% remote', 26);
    await add('Intro', 24, 25, { candidateId: bob.id });
    expect(await titles({ q: ' SYSTEM ' })).toEqual(['System design']);
    expect(await titles({ q: 'alice' })).toEqual(['System design', '100% remote']);
    expect(await titles({ q: '%' })).toEqual(['100% remote']);
    expect(await titles({ q: '_' })).toEqual(['Intro']);
    expect(await titles({ q: '\\' })).toEqual([]);
    expect(await titles({ q: '' })).toHaveLength(3);
  });

  it('shows only the meetings of the current user with mine=true', async () => {
    await add('with Dan', 24, 25, { interviewerIds: [dan.id] });
    await add('without', 26);
    expect(await titles({ mine: 'true' })).toEqual(['with Dan']);
    expect(await titles({ mine: 'true' }, recruiter)).toEqual([]);
    expect(await titles({ mine: 'false' })).toEqual(['with Dan', 'without']);
  });

  it('pages through every meeting exactly once, also when many start at the same time', async () => {
    const candidates = await Promise.all(Array.from({ length: 7 }, (_, i) => createCandidate(db, `Candidate ${i}`)));
    for (const [i, candidate] of candidates.entries()) await add(`M${i}`, 24, 25, { candidateId: candidate.id });
    const pages = await Promise.all([1, 2, 3].map((page) => titles({ page, pageSize: 3 })));
    expect(pages.map((page) => page.length)).toEqual([3, 3, 1]);
    expect(pages.flat().sort()).toEqual(['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6']);

    for (const page of [4, Number.MAX_SAFE_INTEGER]) {
      expect((await list({ page, pageSize: 3 }).expect(200)).body).toEqual({
        data: [],
        pagination: { page, pageSize: 3, total: 7, totalPages: 3 },
      });
    }
  });

  it.each([
    ['upcoming', 24, ['1', '2', '3', '4']],
    ['history', -5, ['4', '3', '2', '1']],
  ])('orders %s meetings that start at the same time by id', async (view, start, expected) => {
    // Neither the order of creation nor its reverse matches the order of the ids.
    for (const digit of ['2', '4', '1', '3']) {
      const { id: candidateId } = await createCandidate(db);
      await add(digit, start, start + 1, { id: `${digit}0000000-0000-4000-8000-000000000000`, candidateId });
    }

    // The index on (start_at, id) returns this order even without asking for it, so the query has to work without it.
    const url = new URL(getTestDatabaseUrl());
    url.searchParams.set('options', '-c enable_indexscan=off');
    const withoutIndex = createPrismaClient(url.href);
    try {
      const response = await request(createTestApp(withoutIndex))
        .get('/api/meetings')
        .query({ view })
        .set('Cookie', cookieFor(dan));
      expect(bodyOf(response).data.map((meeting) => meeting.title)).toEqual(expected);
    } finally {
      await withoutIndex.$disconnect();
    }
  });

  it('answers with 0 pages when there is nothing', async () => {
    expect(bodyOf(await list()).pagination).toEqual({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  });

  it.each([
    ['view', 'all'],
    ['status', 'DONE'],
    ['mine', 'yes'],
    ['page', '0'],
    ['page', '1.5'],
    ['page', '99999999999999999999'],
    ['pageSize', '51'],
    ['pageSize', '0'],
    ['q', 'x'.repeat(201)],
    ['q', 'a\u0000'],
  ])('rejects %s=%j', async (field, value) => {
    const response = await list({ [field]: value });
    expect(response.status).toBe(400);
    expect(errorOf(response).code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual([field]);
  });
});
