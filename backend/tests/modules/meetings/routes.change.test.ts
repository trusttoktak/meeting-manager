import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Candidate, Meeting, User } from '../../../src/generated/prisma/client.js';
import { cookieFor, createTestApp, createTestDatabaseClient } from '../../helpers/app.js';
import {
  createCandidate,
  createMeeting,
  createUser,
  duringUncommitted,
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
  dan = await createUser(db, 'Dan');
  mia = await createUser(db, 'Mia');
  alice = await createCandidate(db, 'Alice');
});
afterAll(() => db.$disconnect());

const times = (start: number, end = start + 1) => ({ startAt: hoursFromNow(start), endAt: hoursFromNow(end) });
const meetingAt = (start: number, end = start + 1, options: Partial<MeetingOptions> = {}): Promise<Meeting> =>
  createMeeting(db, { candidateId: alice.id, createdById: recruiter.id, ...times(start, end), ...options });

const call = (method: 'post' | 'patch' | 'delete', path: string, user: User = recruiter) =>
  request(app)[method](`/api/meetings/${path}`).set('Cookie', cookieFor(user));
const patch = (id: string, body: object, user?: User) => call('patch', id, user).send(body);
const cancel = (id: string, user?: User) => call('post', `${id}/cancel`, user);
const feedback = (id: string, body: object, user?: User) => call('post', `${id}/feedback`, user).send(body);

const codeOf = (response: request.Response) => errorOf(response)?.code;
const activities = () => db.meetingActivity.findMany({ orderBy: { createdAt: 'asc' } });

describe('every change to a meeting', () => {
  const requests = (id: string) =>
    [
      ['patch', id],
      ['post', `${id}/cancel`],
      ['delete', id],
      ['post', `${id}/feedback`],
    ] as const;

  it('answers 401 without a session', async () => {
    const meeting = await meetingAt(24);
    for (const [method, path] of requests(meeting.id)) await request(app)[method](`/api/meetings/${path}`).expect(401);
  });

  it('R7: answers 403 to an interviewer, even for a meeting that does not exist', async () => {
    const meeting = await meetingAt(24, 25, { interviewerIds: [dan.id] });
    for (const id of [meeting.id, UNKNOWN_ID]) {
      for (const [method, path] of requests(id).slice(0, 3)) {
        expect(codeOf(await call(method, path, dan))).toBe('FORBIDDEN');
      }
    }
    expect(await db.meeting.count()).toBe(1);
  });

  it('checks the session and R7 before the body on the paths that take none', async () => {
    const meeting = await meetingAt(24, 25, { interviewerIds: [dan.id] });
    for (const [method, path] of [requests(meeting.id)[1], requests(meeting.id)[2]]) {
      await request(app)[method](`/api/meetings/${path}`).send({ reason: 'x' }).expect(401);
      expect(codeOf(await call(method, path, dan).send({ reason: 'x' })), `${method} ${path}`).toBe('FORBIDDEN');
    }
  });

  it('answers 404 to an unknown or malformed id, before looking at the body', async () => {
    for (const id of [UNKNOWN_ID, 'nope']) {
      for (const [method, path] of requests(id)) {
        const response = await call(method, path).set('Content-Type', 'application/json').send('{broken');
        expect(response.status, `${method} ${path}`).toBe(404);
        expect(codeOf(response)).toBe('NOT_FOUND');
      }
    }
  });
});

describe('PATCH /api/meetings/:id', () => {
  it('changes only the fields that are sent and records what changed', async () => {
    const meeting = await meetingAt(24, 25, { interviewerIds: [dan.id], description: 'Old notes' });
    const { startAt, endAt } = times(48);
    const response = await patch(meeting.id, {
      startAt,
      endAt,
      status: 'CONFIRMED',
      description: 'New notes',
      interviewerIds: [mia.id, dan.id],
    });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: meeting.id,
      title: 'Interview',
      type: 'ONSITE',
      startAt,
      endAt,
      status: 'CONFIRMED',
      description: 'New notes',
      interviewers: [{ name: 'Dan' }, { name: 'Mia' }],
    });

    const [activity, ...others] = await activities();
    expect(others).toEqual([]);
    expect(activity).toMatchObject({ meetingId: meeting.id, actorId: recruiter.id, action: 'UPDATED' });
    expect(activity?.changes).toHaveLength(5);
    expect(activity?.changes).toEqual(
      expect.arrayContaining([
        { field: 'startAt', from: meeting.startAt.toISOString(), to: startAt },
        { field: 'endAt', from: meeting.endAt.toISOString(), to: endAt },
        { field: 'status', from: 'PENDING', to: 'CONFIRMED' },
        { field: 'description', from: null, to: null },
        { field: 'interviewers', from: ['Dan'], to: ['Dan', 'Mia'] },
      ]),
    );
  });

  it.each([
    ['type', 'ONSITE', 'ZOOM'],
    ['title', 'Interview', 'Round 2'],
  ])('saves and records a change of only the %s', async (field, from, to) => {
    const { id } = await meetingAt(24, 25, { interviewerIds: [dan.id] });
    const before = await db.meeting.findUniqueOrThrow({ where: { id } });
    const response = await patch(id, { [field]: to });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id, [field]: to });
    expect(await db.meeting.findUniqueOrThrow({ where: { id } })).toEqual({
      ...before,
      [field]: to,
      updatedAt: expect.any(Date) as Date,
    });
    expect(await activities()).toMatchObject([{ action: 'UPDATED', changes: [{ field, from, to }] }]);
  });

  it('records nothing when no value changes', async () => {
    const meeting = await meetingAt(24, 25, { interviewerIds: [dan.id, mia.id] });
    const response = await patch(meeting.id, {
      title: ' Interview ',
      description: '',
      startAt: meeting.startAt.toISOString(),
      interviewerIds: [mia.id, dan.id],
    });
    expect(response.status).toBe(200);
    expect((response.body as { updatedAt: string }).updatedAt).toBe(meeting.updatedAt.toISOString());
    expect(await activities()).toEqual([]);
  });

  it('clears the notes and generates an empty title again from the current candidate', async () => {
    const meeting = await meetingAt(24, 25, { description: 'Notes' });
    await db.candidate.update({ where: { id: alice.id }, data: { name: 'Alicia', position: 'QA_ENGINEER' } });
    const response = await patch(meeting.id, { title: '', description: '  ' });
    expect(response.body).toMatchObject({ title: 'Alicia – QA Engineer', description: null });
  });

  it('removes every interviewer with an empty list', async () => {
    const meeting = await meetingAt(24, 25, { interviewerIds: [dan.id] });
    expect((await patch(meeting.id, { interviewerIds: [] })).body).toMatchObject({ interviewers: [] });
    expect(await db.meetingInterviewer.count()).toBe(0);
  });

  it('keeps someone whose account was disabled later, but does not add such a person', async () => {
    const meeting = await meetingAt(24, 25, { interviewerIds: [dan.id] });
    await db.user.updateMany({ where: { id: { in: [dan.id, mia.id] } }, data: { status: 'DISABLED' } });
    await patch(meeting.id, { title: 'Still with Dan', interviewerIds: [dan.id] }).expect(200);

    const response = await patch(meeting.id, { interviewerIds: [dan.id, mia.id] });
    expect(response.status).toBe(400);
    expect(errorOf(response).details).toEqual([
      { field: 'interviewerIds', message: expect.stringContaining('Mia') as string },
    ]);
  });

  it.each([
    ['an empty body', {}, ['']],
    ['a candidate', { candidateId: UNKNOWN_ID }, ['candidateId']],
    ['a cancelled status', { status: 'CANCELLED' }, ['status']],
    ['null notes', { description: null }, ['description']],
  ])('rejects %s', async (_case, body, fields) => {
    const meeting = await meetingAt(24);
    const response = await patch(meeting.id, body);
    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(fields);
  });

  it('R1: checks one new time against the stored other one', async () => {
    const meeting = await meetingAt(24, 25);
    expect(fieldsOf(await patch(meeting.id, { startAt: hoursFromNow(26) }).expect(400))).toEqual(['endAt']);
    expect(fieldsOf(await patch(meeting.id, { endAt: hoursFromNow(23) }).expect(400))).toEqual(['endAt']);
    await patch(meeting.id, { endAt: hoursFromNow(27) }).expect(200);
  });

  it('R2: checks the start only when it really changes', async () => {
    const past = await meetingAt(-3, -2);
    await patch(past.id, { title: 'Renamed', startAt: past.startAt.toISOString() }).expect(200);
    await patch(past.id, { endAt: hoursFromNow(-1) }).expect(200);
    expect(fieldsOf(await patch(past.id, { startAt: hoursFromNow(-4) }).expect(400))).toEqual(['startAt']);
  });

  it('R4: rejects a cancelled meeting, after validation and before R12', async () => {
    const meeting = await meetingAt(24, 25, { status: 'CANCELLED' });
    await db.candidate.update({ where: { id: alice.id }, data: { outcome: 'PASSED' } });
    expect(codeOf(await patch(meeting.id, { title: 'x' }).expect(409))).toBe('MEETING_CANCELLED');
    expect(codeOf(await patch(meeting.id, times(48)).expect(409))).toBe('MEETING_CANCELLED');
    await patch(meeting.id, { startAt: hoursFromNow(-1) }).expect(400);
  });

  it('R4 comes after a 400 about interviewerIds', async () => {
    const meeting = await meetingAt(24, 25, { status: 'CANCELLED' });
    const disabled = await createUser(db, 'Gone', { status: 'DISABLED' });
    for (const id of [UNKNOWN_ID, disabled.id]) {
      const response = await patch(meeting.id, { interviewerIds: [id] });
      expect(response.status).toBe(400);
      expect(fieldsOf(response)).toEqual(['interviewerIds']);
    }
  });

  it('R4: does not bring back a meeting that is being cancelled at the same moment', async () => {
    const meeting = await meetingAt(24);
    const response = await duringUncommitted(
      db,
      (tx) => tx.meeting.update({ where: { id: meeting.id }, data: { status: 'CANCELLED' } }),
      () => patch(meeting.id, { status: 'CONFIRMED' }),
    );
    expect(response.status).toBe(409);
    expect(codeOf(response)).toBe('MEETING_CANCELLED');
    expect((await db.meeting.findUniqueOrThrow({ where: { id: meeting.id } })).status).toBe('CANCELLED');
  });

  it('answers 404 when the meeting is deleted at the same moment', async () => {
    const meeting = await meetingAt(24);
    const response = await duringUncommitted(
      db,
      (tx) => tx.meeting.delete({ where: { id: meeting.id } }),
      () => patch(meeting.id, { title: 'x' }),
    );
    expect(response.status).toBe(404);
  });

  it('R12: rejects a new time for a closed candidate, but allows other changes', async () => {
    const meeting = await meetingAt(24, 25);
    await db.candidate.update({ where: { id: alice.id }, data: { outcome: 'REJECTED' } });
    expect(codeOf(await patch(meeting.id, { endAt: hoursFromNow(26) }).expect(409))).toBe('CANDIDATE_CLOSED');
    expect(codeOf(await patch(meeting.id, times(48)).expect(409))).toBe('CANDIDATE_CLOSED');
    await patch(meeting.id, { title: 'Renamed', endAt: meeting.endAt.toISOString() }).expect(200);
  });

  it('R12: waits for someone who is closing the candidate at the same moment', async () => {
    const meeting = await meetingAt(24);
    const response = await duringUncommitted(
      db,
      (tx) => tx.candidate.update({ where: { id: alice.id }, data: { outcome: 'REJECTED' } }),
      () => patch(meeting.id, times(48)),
    );
    expect(codeOf(response)).toBe('CANDIDATE_CLOSED');
  });

  it('R3: rejects a move onto another meeting of the candidate, but not onto itself', async () => {
    await meetingAt(24, 25);
    const meeting = await meetingAt(30, 32);
    await patch(meeting.id, times(31, 33)).expect(200);
    const response = await patch(meeting.id, times(24));
    expect(response.status).toBe(409);
    expect(errorOf(response)).toMatchObject({
      code: 'CANDIDATE_OVERLAP',
      details: [{ field: 'startAt', message: 'Alice already has a meeting at this time.' }],
    });
    expect(await activities()).toHaveLength(1);
  });

  it('R8: rejects a move or a new interviewer when that person is busy, and names the person', async () => {
    const bob = await createCandidate(db, 'Bob');
    await meetingAt(24, 25, { candidateId: bob.id, interviewerIds: [dan.id] });
    const withDan = await meetingAt(30, 31, { interviewerIds: [dan.id, mia.id] });
    const withMia = await meetingAt(24, 25, { interviewerIds: [] });
    const danIsBusy = [{ field: 'startAt', message: 'Dan is busy at this time.' }];

    const added = await patch(withMia.id, { interviewerIds: [dan.id, mia.id] });
    expect(errorOf(added)).toMatchObject({ code: 'INTERVIEWER_OVERLAP', details: danIsBusy });

    await db.meeting.delete({ where: { id: withMia.id } });
    const moved = await patch(withDan.id, times(24));
    expect(errorOf(moved)).toMatchObject({ code: 'INTERVIEWER_OVERLAP', details: danIsBusy });
  });

  it('R3 comes before R8 when a move breaks both', async () => {
    await meetingAt(24, 25, { interviewerIds: [dan.id] });
    const meeting = await meetingAt(30, 31, { interviewerIds: [dan.id] });
    expect(codeOf(await patch(meeting.id, times(24)).expect(409))).toBe('CANDIDATE_OVERLAP');
  });

  it('R8: lets only one of two simultaneous moves to the same time through', async () => {
    const bob = await createCandidate(db, 'Bob');
    const first = await meetingAt(24, 25, { interviewerIds: [dan.id] });
    const second = await meetingAt(30, 31, { candidateId: bob.id, interviewerIds: [dan.id] });
    const responses = await Promise.all([patch(first.id, times(40)), patch(second.id, times(40))]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    const rejected = responses.find((response) => response.status === 409);
    expect(rejected && codeOf(rejected)).toBe('INTERVIEWER_OVERLAP');
  });

  it('R8: can move a meeting and remove the busy interviewer in one request', async () => {
    const bob = await createCandidate(db, 'Bob');
    await meetingAt(24, 25, { candidateId: bob.id, interviewerIds: [dan.id] });
    const meeting = await meetingAt(30, 31, { interviewerIds: [dan.id] });
    const response = await patch(meeting.id, { ...times(24), interviewerIds: [mia.id] });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ interviewers: [{ name: 'Mia' }] });
  });
});

describe('POST /api/meetings/:id/cancel', () => {
  it('cancels the meeting, frees everyone and records it', async () => {
    const meeting = await meetingAt(24, 25, { interviewerIds: [dan.id] });
    const response = await cancel(meeting.id);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: meeting.id, status: 'CANCELLED', interviewers: [{ name: 'Dan' }] });
    expect(await activities()).toMatchObject([{ action: 'CANCELLED', actorId: recruiter.id, changes: [] }]);
    await meetingAt(24, 25, { interviewerIds: [dan.id] });
  });

  it('R4: cannot cancel twice, also not at the same moment', async () => {
    const meeting = await meetingAt(24);
    const responses = await Promise.all([cancel(meeting.id), cancel(meeting.id)]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(codeOf(await cancel(meeting.id))).toBe('MEETING_CANCELLED');
    expect(await activities()).toHaveLength(1);

    const cancelledAndEnded = await meetingAt(-2, -1, { status: 'CANCELLED' });
    expect(codeOf(await cancel(cancelledAndEnded.id))).toBe('MEETING_CANCELLED');
  });

  it('R4: waits for someone who is cancelling the meeting at the same moment, and records one cancellation', async () => {
    const meeting = await meetingAt(24);
    const response = await duringUncommitted(
      db,
      (tx) =>
        tx.meeting.update({
          where: { id: meeting.id },
          data: { status: 'CANCELLED', activities: { create: { actorId: dan.id, action: 'CANCELLED' } } },
        }),
      () => cancel(meeting.id),
    );
    expect(response.status).toBe(409);
    expect(codeOf(response)).toBe('MEETING_CANCELLED');
    expect(await activities()).toMatchObject([{ action: 'CANCELLED', actorId: dan.id }]);
  });

  it('R5: waits for someone who is moving the meeting into the past at the same moment', async () => {
    const meeting = await meetingAt(24);
    const response = await duringUncommitted(
      db,
      (tx) => tx.meeting.update({ where: { id: meeting.id }, data: times(-2, -1) }),
      () => cancel(meeting.id),
    );
    expect(response.status).toBe(409);
    expect(codeOf(response)).toBe('MEETING_ENDED');
    expect(await db.meeting.findUniqueOrThrow({ where: { id: meeting.id } })).toMatchObject({ status: 'PENDING' });
    expect(await activities()).toEqual([]);
  });

  it('R5: cannot cancel a meeting that has ended, but can while it is running', async () => {
    const ended = await meetingAt(-2, -1);
    expect(codeOf(await cancel(ended.id).expect(409))).toBe('MEETING_ENDED');
    await cancel((await meetingAt(-1, 1)).id).expect(200);
  });

  it('takes no body: {} cancels, and any field answers 400 like an unknown field anywhere else', async () => {
    const [kept, cancelled] = [await meetingAt(24), await meetingAt(26)];
    const unknownField = errorOf(await patch(kept.id, { reason: 'x' }).expect(400));

    const response = await cancel(kept.id).send({ reason: 'x' });
    expect(response.status).toBe(400);
    expect(errorOf(response)).toEqual(unknownField);
    expect(await db.meeting.findUniqueOrThrow({ where: { id: kept.id } })).toMatchObject({ status: 'PENDING' });
    expect(await activities()).toEqual([]);

    await cancel(cancelled.id).send({}).expect(200);
  });

  it('R4 and R5 come after a 400 about the body', async () => {
    const cancelled = await meetingAt(24, 25, { status: 'CANCELLED' });
    const ended = await meetingAt(-2, -1);
    for (const meeting of [cancelled, ended]) {
      const response = await cancel(meeting.id).send({ reason: 'x' });
      expect(response.status).toBe(400);
      expect(fieldsOf(response)).toEqual(['reason']);
    }
  });
});

describe('DELETE /api/meetings/:id', () => {
  it('deletes the meeting in every status, with everything that belongs to it, and keeps the candidate', async () => {
    const meetings = [
      await meetingAt(-3, -2, { interviewerIds: [dan.id] }),
      await meetingAt(24),
      await meetingAt(24, 25, { status: 'CANCELLED' }),
    ];
    await feedback(meetings[0]?.id ?? '', { rating: 5, comment: 'Great' }).expect(201);
    await patch(meetings[1]?.id ?? '', { title: 'Renamed' }).expect(200);
    for (const { id } of meetings) {
      const response = await call('delete', id);
      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      await call('delete', id).expect(404);
    }
    expect(await db.feedback.count()).toBe(0);
    expect(await activities()).toEqual([]);
    expect(await db.candidate.count()).toBe(1);
  });

  it('takes no body: {} deletes, and any field answers 400 like an unknown field anywhere else', async () => {
    const [kept, deleted] = [await meetingAt(24), await meetingAt(26)];
    const unknownField = errorOf(await patch(kept.id, { reason: 'x' }).expect(400));

    const response = await call('delete', kept.id).send({ reason: 'x' });
    expect(response.status).toBe(400);
    expect(errorOf(response)).toEqual(unknownField);
    expect(await db.meeting.count({ where: { id: kept.id } })).toBe(1);

    await call('delete', deleted.id).send({}).expect(204);
    expect(await db.meeting.count({ where: { id: deleted.id } })).toBe(0);
  });
});

describe('POST /api/meetings/:id/feedback', () => {
  const good = { rating: 4, comment: ' Clear answers ' };

  it('adds feedback once the meeting has started, as often as needed', async () => {
    const meeting = await meetingAt(-1, 1, { interviewerIds: [dan.id] });
    const response = await feedback(meeting.id, good, dan);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String) as string,
      rating: 4,
      comment: 'Clear answers',
      author: { id: dan.id, name: 'Dan' },
      createdAt: expect.stringMatching(/Z$/) as string,
    });
    await feedback(meeting.id, good, dan).expect(201);
    expect(await db.feedback.count()).toBe(2);
  });

  it('R9: lets only interviewers of the meeting in, unless they may comment on any meeting', async () => {
    const meeting = await meetingAt(-2, -1, { interviewerIds: [dan.id] });
    const response = await feedback(meeting.id, { rating: 'bad' }, mia);
    expect(response.status).toBe(403);
    expect(codeOf(response)).toBe('FORBIDDEN');
    await feedback(meeting.id, good, recruiter).expect(201);
  });

  it('R9 comes after 404: answers 404 to an interviewer when the meeting does not exist', async () => {
    const response = await feedback(UNKNOWN_ID, good, dan);
    expect(response.status).toBe(404);
    expect(codeOf(response)).toBe('NOT_FOUND');
  });

  it('R9: rejects an interviewer who is being removed at the same moment', async () => {
    const meeting = await meetingAt(-1, 1, { interviewerIds: [dan.id] });
    const response = await duringUncommitted(
      db,
      async (tx) => {
        await tx.meetingInterviewer.deleteMany({ where: { meetingId: meeting.id } });
        await tx.meeting.update({ where: { id: meeting.id }, data: { title: 'Without Dan' } });
      },
      () => feedback(meeting.id, good, dan),
    );
    expect(response.status).toBe(403);
    expect(await db.feedback.count()).toBe(0);
  });

  it('R6: rejects feedback before the meeting starts', async () => {
    const meeting = await meetingAt(1, 2, { interviewerIds: [dan.id] });
    expect(codeOf(await feedback(meeting.id, good, dan).expect(409))).toBe('MEETING_NOT_STARTED');
  });

  it('R4: rejects feedback for a cancelled meeting, also when it has not started', async () => {
    for (const start of [-2, 2]) {
      const meeting = await meetingAt(start, start + 1, { status: 'CANCELLED' });
      expect(codeOf(await feedback(meeting.id, good).expect(409))).toBe('MEETING_CANCELLED');
    }
  });

  it('R4: rejects feedback while the meeting is being cancelled', async () => {
    const meeting = await meetingAt(-1, 1);
    const response = await duringUncommitted(
      db,
      (tx) => tx.meeting.update({ where: { id: meeting.id }, data: { status: 'CANCELLED' } }),
      () => feedback(meeting.id, good),
    );
    expect(codeOf(response)).toBe('MEETING_CANCELLED');
    expect(await db.feedback.count()).toBe(0);
  });

  it('R4 and R6 come after a 400 about the body', async () => {
    const cancelled = await meetingAt(-2, -1, { status: 'CANCELLED', interviewerIds: [dan.id] });
    const notStarted = await meetingAt(2, 3, { interviewerIds: [dan.id] });
    for (const meeting of [cancelled, notStarted]) {
      const response = await feedback(meeting.id, { rating: 0, comment: 'x' }, dan);
      expect(response.status).toBe(400);
      expect(fieldsOf(response)).toEqual(['rating']);
    }
  });

  it.each([
    [{}, ['comment', 'rating']],
    [{ rating: 0, comment: 'x' }, ['rating']],
    [{ rating: 6, comment: 'x' }, ['rating']],
    [{ rating: 4.5, comment: 'x' }, ['rating']],
    [{ rating: '4', comment: 'x' }, ['rating']],
    [{ rating: 4, comment: '  ' }, ['comment']],
    [{ rating: 4, comment: 'x'.repeat(5001) }, ['comment']],
    [{ rating: 4, comment: 'x', author: 'me' }, ['author']],
  ])('rejects %j', async (body, fields) => {
    const meeting = await meetingAt(-1, 1);
    const response = await feedback(meeting.id, body);
    expect(response.status).toBe(400);
    expect(fieldsOf(response)?.sort()).toEqual(fields);
  });
});
