import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Candidate, User } from '../../../src/generated/prisma/client.js';
import { cookieFor, createTestApp, createTestDatabaseClient } from '../../helpers/app.js';
import { createCandidate, createMeeting, createUser, resetDatabase, waitForBlockedQuery } from '../../helpers/database.js';
import { errorOf } from '../../helpers/http.js';
import { hoursFromNow } from '../../helpers/time.js';

const db = createTestDatabaseClient();
const app = createTestApp(db);
const UNKNOWN_ID = '0b9c1c1e-58a8-4b8e-9a55-0f1f3a2b4c5d';

interface Activity {
  id: string;
  action: string;
  createdAt: string;
  actor: object;
  changes: { field: string; from: unknown; to: unknown }[];
}

let recruiter: User;
let dan: User;
let mia: User;
let alice: Candidate;

beforeEach(async () => {
  await resetDatabase(db);
  recruiter = await createUser(db, 'Rin', { role: 'RECRUITER' });
  dan = await createUser(db, 'Dan');
  mia = await createUser(db, 'Mia');
  alice = await createCandidate(db, 'Alice');
});
afterAll(() => db.$disconnect());

const send = (method: 'post' | 'patch', path: string, user: User, body: object = {}) =>
  request(app)[method](`/api/meetings${path}`).set('Cookie', cookieFor(user)).send(body);
const getActivity = (id: string, user = dan) =>
  request(app).get(`/api/meetings/${id}/activity`).set('Cookie', cookieFor(user));
const listOf = async (id: string) => ((await getActivity(id).expect(200)).body as { data: Activity[] }).data;
const addMeeting = (start = 24, interviewerIds: string[] = []) =>
  createMeeting(db, {
    candidateId: alice.id,
    createdById: recruiter.id,
    startAt: hoursFromNow(start),
    endAt: hoursFromNow(start + 1),
    interviewerIds,
  });

describe('GET /api/meetings/:id/activity', () => {
  it('answers 401 without a session and 404 to an unknown or malformed id', async () => {
    const { id } = await addMeeting();
    await request(app).get(`/api/meetings/${id}/activity`).expect(401);
    for (const id of [UNKNOWN_ID, 'nope']) expect(errorOf(await getActivity(id).expect(404)).code).toBe('NOT_FOUND');
  });

  it('tells both roles who did what, newest first, without the text of the notes', async () => {
    const mona = await createUser(db, 'Mona', { role: 'RECRUITER' });
    const created = await send('post', '', recruiter, {
      candidateId: alice.id,
      startAt: hoursFromNow(24),
      endAt: hoursFromNow(25),
      type: 'ONSITE',
      description: 'Secret one',
      interviewerIds: [dan.id],
    }).expect(201);
    const { id } = created.body as { id: string };
    const changes = { startAt: hoursFromNow(23), description: 'Secret two', interviewerIds: [mia.id, dan.id] };
    await send('patch', `/${id}`, mona, changes).expect(200);
    await send('post', `/${id}/cancel`, recruiter).expect(200);

    const response = await getActivity(id);
    expect(response.status).toBe(200);
    const entry = { id: expect.any(String) as string, createdAt: expect.any(String) as string };
    expect(response.body).toEqual({
      data: [
        { ...entry, action: 'CANCELLED', actor: { id: recruiter.id, name: 'Rin' }, changes: [] },
        {
          ...entry,
          action: 'UPDATED',
          actor: { id: mona.id, name: 'Mona' },
          changes: [
            { field: 'startAt', from: hoursFromNow(24), to: hoursFromNow(23) },
            { field: 'description', from: null, to: null },
            { field: 'interviewers', from: ['Dan'], to: ['Dan', 'Mia'] },
          ],
        },
        { ...entry, action: 'CREATED', actor: { id: recruiter.id, name: 'Rin' }, changes: [] },
      ],
    });
    expect(response.text).not.toContain('Secret');
    expect((await getActivity(id, recruiter).expect(200)).body).toEqual(response.body);
  });

  it('returns the latest 50 entries of this meeting only, with the time of each', async () => {
    const [meeting, other] = [await addMeeting(24), await addMeeting(48)];
    const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 0, minute));
    const entry = { meetingId: meeting.id, actorId: recruiter.id, action: 'UPDATED' as const };
    await db.meetingActivity.createMany({
      data: Array.from({ length: 52 }, (_, minute) => ({ ...entry, createdAt: at(minute) })),
    });
    await db.meetingActivity.create({ data: { ...entry, meetingId: other.id, createdAt: at(99) } });

    const newestFirst = Array.from({ length: 50 }, (_, index) => at(51 - index).toISOString());
    expect((await listOf(meeting.id)).map(({ createdAt }) => createdAt)).toEqual(newestFirst);
    expect(await listOf(other.id)).toHaveLength(1);
  });

  it('orders entries of the same moment by id', async () => {
    const { id } = await addMeeting();
    const entry = { meetingId: id, actorId: recruiter.id, action: 'UPDATED' as const, createdAt: new Date() };
    await db.meetingActivity.createMany({ data: Array.from({ length: 10 }, () => entry) });
    const ids = (await listOf(id)).map((activity) => activity.id);
    expect(ids).toHaveLength(10);
    expect(ids).toEqual(ids.toSorted().reverse());
  });

  it('keeps the real order when a change had to wait for an earlier one', async () => {
    const { id } = await addMeeting();
    const waiting = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM candidates WHERE id = ${alice.id}::uuid FOR UPDATE`;
      const started = Promise.resolve(send('patch', `/${id}`, recruiter, { title: 'Second' }));
      started.catch(() => undefined);
      await waitForBlockedQuery(db);
      // Saved after the other request has started, but before it gets its turn.
      const changes = [{ field: 'title', from: 'Interview', to: 'First' }];
      await tx.meeting.update({ where: { id }, data: { title: 'First' } });
      await tx.meetingActivity.create({ data: { meetingId: id, actorId: recruiter.id, action: 'UPDATED', changes } });
      return { started };
    });
    expect((await waiting.started).status).toBe(200);
    expect((await listOf(id)).map(({ changes }) => changes)).toEqual([
      [{ field: 'title', from: 'First', to: 'Second' }],
      [{ field: 'title', from: 'Interview', to: 'First' }],
    ]);
  });
});

describe('when the activity cannot be saved', () => {
  beforeEach(() => db.$executeRaw`ALTER TABLE meeting_activities ADD CONSTRAINT always_fails CHECK (false) NOT VALID`);
  afterEach(() => db.$executeRaw`ALTER TABLE meeting_activities DROP CONSTRAINT always_fails`);

  it.each([
    ['a change', 'patch', '', { title: 'Round 2', startAt: hoursFromNow(23), interviewerIds: [] }],
    ['a cancellation', 'post', '/cancel', {}],
  ] as const)('%s is not saved either', async (_case, method, path, body) => {
    const { id } = await addMeeting(24, [dan.id]);
    const stored = () => db.meeting.findUniqueOrThrow({ where: { id }, include: { interviewers: true } });
    const before = await stored();
    await send(method, `/${id}${path}`, recruiter, body).expect(500);
    expect(await stored()).toEqual(before);
  });
});
