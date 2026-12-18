import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { request } from '../../src/api/client';
import type { MeetingCreateInput } from '../../src/api/types';
import { ids, MOCK_PASSWORD, resetDb, signInAs } from '../../src/mocks/db';
import { handlers } from '../../src/mocks/handlers';

// The mock API stands in for the backend, so the screens need it to follow SPEC 5, 7 and 8.
const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => {
  resetDb();
  signInAs(ids.recruiter);
});
afterAll(() => server.close());

const HOUR = 3_600_000;
const inDays = (days: number, hours = 0) => new Date(Date.now() + days * 24 * HOUR + hours * HOUR).toISOString();
const newCandidate = { name: 'Zed', email: 'zed@example.com', position: 'QA_ENGINEER' } as const;
const book = (input: Partial<MeetingCreateInput> = {}) =>
  request('post', '/meetings', {
    body: { candidate: newCandidate, startAt: inDays(90), endAt: inDays(90, 1), type: 'ONSITE', ...input },
  });
const list = (query: { view?: 'upcoming' | 'history'; mine?: boolean; q?: string; status?: 'PENDING' | 'CONFIRMED' | 'CANCELLED'; page?: number; pageSize?: number } = {}) =>
  request('get', '/meetings', { query: { pageSize: 50, ...query } });

describe('mock auth', () => {
  it('logs in, reports the permissions of SPEC 5, and logs out', async () => {
    signInAs(null);
    await expect(request('get', '/auth/me')).resolves.toEqual({ user: null, permissions: [] });
    await request('post', '/auth/login', { body: { email: 'DAN@example.com', password: MOCK_PASSWORD } });
    const session = await request('get', '/auth/me');
    expect(session.user).toMatchObject({ name: 'Dan', role: 'INTERVIEWER' });
    expect([...session.permissions].sort()).toEqual(['candidate:read', 'candidate:update-notes', 'feedback:create', 'meeting:read']);
    await request('post', '/auth/logout');
    await expect(request('get', '/auth/me')).resolves.toEqual({ user: null, permissions: [] });
    // Other paths still need a session
    await expect(list()).rejects.toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
  });

  it.each([
    ['recruiter@example.com', 'wrong', 401, 'INVALID_CREDENTIALS'],
    ['nobody@example.com', MOCK_PASSWORD, 401, 'INVALID_CREDENTIALS'],
    ['nok@example.com', 'wrong', 401, 'INVALID_CREDENTIALS'],
    ['nok@example.com', MOCK_PASSWORD, 403, 'ACCOUNT_PENDING'],
  ])('R10: login as %s with %s gives %i %s', async (email, password, status, code) => {
    await expect(request('post', '/auth/login', { body: { email, password } })).rejects.toMatchObject({ status, code });
  });

  it('registers as pending and rejects a used email', async () => {
    const body = { name: 'New', email: 'new@example.com', password: 'Str0ng!pass' };
    await expect(request('post', '/auth/register', { body })).resolves.toEqual({ status: 'PENDING' });
    await expect(request('post', '/auth/register', { body })).rejects.toMatchObject({ status: 409, code: 'EMAIL_TAKEN' });
  });

  it('R7: checks permission before anything else', async () => {
    signInAs(ids.dan);
    await expect(book({ startAt: inDays(-1) })).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    await expect(request('get', '/users')).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe('mock meetings', () => {
  it('has about 25 meetings covering both views and every status (SPEC 7)', async () => {
    const upcoming = await list();
    const history = await list({ view: 'history' });
    const all = [...upcoming.data, ...history.data];
    expect(all.length).toBeGreaterThanOrEqual(23);
    expect(new Set(all.map((m) => m.status)).size).toBe(3);
    expect(new Set(all.map((m) => m.candidate.outcome)).size).toBe(3);
    expect(upcoming.data.every((m) => m.status !== 'CANCELLED' && Date.parse(m.endAt) > Date.now())).toBe(true);
    expect(history.data.every((m) => m.status === 'CANCELLED' || Date.parse(m.endAt) <= Date.now())).toBe(true);
    const starts = (page: typeof upcoming) => page.data.map((m) => m.startAt);
    expect(starts(upcoming)).toEqual(starts(upcoming).toSorted());
    expect(starts(history)).toEqual(starts(history).toSorted().reverse());
  });

  it('pages, searches and filters', async () => {
    const all = await list();
    const second = await list({ page: 2, pageSize: 10 });
    expect(second.data.map((m) => m.id)).toEqual(all.data.slice(10, 20).map((m) => m.id));
    expect(second.pagination).toEqual({ page: 2, pageSize: 10, total: all.pagination.total, totalPages: Math.ceil(all.pagination.total / 10) });
    expect((await list({ page: 99 })).data).toEqual([]);

    const found = await list({ q: 'ALICE' });
    expect(found.data.length).toBeGreaterThan(0);
    expect(found.data.every((m) => /alice/i.test(m.title + m.candidate.name))).toBe(true);

    signInAs(ids.mia);
    const mine = await list({ mine: true });
    expect(mine.data.length).toBeGreaterThan(0);
    expect(mine.data.every((m) => m.interviewers.some((person) => person.id === ids.mia))).toBe(true);
  });

  it.each(['PENDING', 'CONFIRMED'] as const)('filters by status %s', async (status) => {
    const everything = (await list()).data;
    const filtered = (await list({ status })).data;
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.map((m) => m.id)).toEqual(everything.filter((m) => m.status === status).map((m) => m.id));
    expect(filtered.length).toBeLessThan(everything.length);
  });

  it('creates a candidate with the default title and status', async () => {
    const meeting = await book({ title: '  ' });
    expect(meeting).toMatchObject({ title: 'Zed – QA Engineer', status: 'PENDING', description: null, interviewers: [], candidate: newCandidate });
  });

  it.each([
    ['R1', { endAt: inDays(89) }, 'endAt'],
    ['R2', { startAt: inDays(-1), endAt: inDays(-1, 1) }, 'startAt'],
    ['an empty candidate name', { candidate: { ...newCandidate, name: ' ' } }, 'candidate.name'],
    ['a title over 200 characters', { title: 'x'.repeat(201) }, 'title'],
    ['notes over 5,000 characters', { description: 'x'.repeat(5001) }, 'description'],
    ['a candidate name over 100 characters', { candidate: { ...newCandidate, name: 'x'.repeat(101) } }, 'candidate.name'],
    ['an email over 254 characters', { candidate: { ...newCandidate, email: `${'x'.repeat(250)}@a.co` } }, 'candidate.email'],
    ['an email that the API does not accept', { candidate: { ...newCandidate, email: 'a!b@example.com' } }, 'candidate.email'],
    ['an unknown interviewer', { interviewerIds: ['00000000-0000-4000-8000-999999999999'] }, 'interviewerIds'],
    ['an interviewer who is not active', { interviewerIds: [ids.nok] }, 'interviewerIds'],
  ])('%s: rejects with the field that is wrong', async (_, input, field) => {
    await expect(book(input)).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR', details: [{ field }] });
  });

  it('R3, R8: names who is busy, and allows back-to-back meetings', async () => {
    const first = await book({ interviewerIds: [ids.dan, ids.mia] });
    const candidateId = first.candidate.id;
    const overlap = { startAt: inDays(90, 0.5), endAt: inDays(90, 1.5) };
    await expect(book({ candidate: undefined, candidateId, ...overlap })).rejects.toMatchObject({
      status: 409, code: 'CANDIDATE_OVERLAP', details: [{ field: 'startAt', message: 'Zed already has a meeting at this time.' }],
    });
    const other = { ...newCandidate, name: 'Yan', email: 'yan@example.com' };
    await expect(book({ candidate: other, interviewerIds: [ids.mia, ids.dan], ...overlap })).rejects.toMatchObject({
      status: 409, code: 'INTERVIEWER_OVERLAP',
      details: [{ field: 'startAt', message: 'Dan is busy at this time.' }, { field: 'startAt', message: 'Mia is busy at this time.' }],
    });
    await expect(book({ candidate: other, interviewerIds: [ids.dan], startAt: first.endAt, endAt: inDays(90, 2) })).resolves.toBeDefined();
  });

  it('R3, R8: also checks when a meeting is moved or gets another interviewer', async () => {
    const taken = await book({ interviewerIds: [ids.dan] });
    const candidateId = taken.candidate.id;
    const later = await book({ candidate: undefined, candidateId, startAt: inDays(91), endAt: inDays(91, 1) });
    await expect(request('patch', '/meetings/{id}', { path: { id: later.id }, body: { startAt: taken.startAt, endAt: taken.endAt } })).rejects.toMatchObject({ code: 'CANDIDATE_OVERLAP' });
    const other = await book({ candidate: { ...newCandidate, name: 'Yan', email: 'yan@example.com' } });
    await expect(request('patch', '/meetings/{id}', { path: { id: other.id }, body: { interviewerIds: [ids.dan] } })).rejects.toMatchObject({ code: 'INTERVIEWER_OVERLAP' });
  });

  it('R12: a closed candidate keeps the meeting time, but other fields can change', async () => {
    const closed = (await list({ view: 'history', q: 'ivy' })).data[0];
    if (!closed) throw new Error('no meeting of a closed candidate');
    const path = { id: closed.id };
    await expect(request('patch', '/meetings/{id}', { path, body: { startAt: inDays(90), endAt: inDays(90, 1) } })).rejects.toMatchObject({ code: 'CANDIDATE_CLOSED' });
    await expect(request('patch', '/meetings/{id}', { path, body: { title: 'Renamed' } })).resolves.toMatchObject({ title: 'Renamed' });
  });

  it('R14: returns the existing candidate for a used email, ignoring case', async () => {
    await expect(book({ candidate: { ...newCandidate, email: 'ALICE@example.com' } })).rejects.toMatchObject({
      status: 409, code: 'CANDIDATE_EXISTS', candidate: { id: ids.alice, name: 'Alice' },
    });
  });

  it('updates only what is sent, and R4: not after cancelling', async () => {
    const meeting = await book({ description: 'Bring a laptop' });
    const path = { id: meeting.id };
    const updated = await request('patch', '/meetings/{id}', { path, body: { status: 'CONFIRMED', description: '' } });
    expect(updated).toMatchObject({ status: 'CONFIRMED', description: null, title: meeting.title, startAt: meeting.startAt });
    const { data } = await request('get', '/meetings/{id}/activity', { path });
    expect(data.map((entry) => entry.action)).toEqual(['UPDATED', 'CREATED']);
    expect(data[0]?.changes).toEqual([{ field: 'description', from: null, to: null }, { field: 'status', from: 'PENDING', to: 'CONFIRMED' }]);

    await expect(request('post', '/meetings/{id}/cancel', { path })).resolves.toMatchObject({ status: 'CANCELLED' });
    const refused = { status: 409, code: 'MEETING_CANCELLED' };
    await expect(request('patch', '/meetings/{id}', { path, body: { title: 'x' } })).rejects.toMatchObject(refused);
    await expect(request('post', '/meetings/{id}/cancel', { path })).rejects.toMatchObject(refused);
    await expect(request('post', '/meetings/{id}/feedback', { path, body: { rating: 5, comment: 'x' } })).rejects.toMatchObject(refused);
  });

  it('R2: an old meeting can still be edited while its start time stays the same', async () => {
    const old = (await list({ view: 'history', status: 'CONFIRMED' })).data[0];
    if (!old) throw new Error('no confirmed meeting in history');
    await expect(request('patch', '/meetings/{id}', { path: { id: old.id }, body: { startAt: old.startAt, title: 'Renamed' } })).resolves.toMatchObject({ title: 'Renamed' });
    await expect(request('post', '/meetings/{id}/cancel', { path: { id: old.id } })).rejects.toMatchObject({ code: 'MEETING_ENDED' });
  });

  it('deletes for good', async () => {
    const { id } = await book();
    await request('delete', '/meetings/{id}', { path: { id } });
    await expect(request('get', '/meetings/{id}', { path: { id } })).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });

  it('R6, R9: feedback needs a started meeting and its own interviewer', async () => {
    const { id } = await book({ interviewerIds: [ids.dan] });
    const body = { rating: 4, comment: 'Clear answers' };
    await expect(request('post', '/meetings/{id}/feedback', { path: { id }, body })).rejects.toMatchObject({ code: 'MEETING_NOT_STARTED' });
    const history = (await list({ view: 'history' })).data.filter((m) => m.status !== 'CANCELLED');
    const dans = history.find((m) => m.interviewers.some((p) => p.id === ids.dan));
    const others = history.find((m) => !m.interviewers.some((p) => p.id === ids.dan));
    if (!dans || !others) throw new Error('the sample data lacks a case');
    const send = (input: { rating: number; comment: string }) => request('post', '/meetings/{id}/feedback', { path: { id: dans.id }, body: input });
    await expect(send(body), 'a recruiter may always').resolves.toMatchObject({ author: { name: 'Demo Recruiter' } });
    for (const rating of [0, 6, 2.5]) await expect(send({ ...body, rating })).rejects.toMatchObject({ status: 400, details: [{ field: 'rating' }] });
    for (const comment of [' ', 'x'.repeat(5001)]) await expect(send({ ...body, comment })).rejects.toMatchObject({ status: 400, details: [{ field: 'comment' }] });
    signInAs(ids.dan);
    await expect(request('post', '/meetings/{id}/feedback', { path: { id: dans.id }, body })).resolves.toMatchObject({ ...body, author: { name: 'Dan' } });
    await expect(request('post', '/meetings/{id}/feedback', { path: { id: others.id }, body })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe('mock candidates and people', () => {
  it('searches by name or email', async () => {
    const { data } = await request('get', '/candidates', { query: { q: 'alice@' } });
    expect(data).toEqual([{ id: ids.alice, name: 'Alice', email: 'alice@example.com', position: 'SOFTWARE_ENGINEER', outcome: 'IN_PROGRESS' }]);
    expect((await request('get', '/candidates')).data.length).toBeLessThanOrEqual(10);
  });

  it('keeps one note per person, and an empty note deletes it', async () => {
    const path = { id: ids.alice };
    const mine = (detail: { notes: { author: { id: string }; body: string }[] }) => detail.notes.filter((n) => n.author.id === ids.recruiter).map((n) => n.body);
    expect(mine(await request('put', '/candidates/{id}/notes', { path, body: { body: 'First' } }))).toEqual(['First']);
    expect(mine(await request('put', '/candidates/{id}/notes', { path, body: { body: 'Second' } }))).toEqual(['Second']);
    expect(mine(await request('put', '/candidates/{id}/notes', { path, body: { body: ' ' } }))).toEqual([]);
  });

  it('rejects a note over 5,000 characters', async () => {
    await expect(request('put', '/candidates/{id}/notes', { path: { id: ids.alice }, body: { body: 'x'.repeat(5001) } })).rejects.toMatchObject({ status: 400, details: [{ field: 'body' }] });
  });

  it('R13, R12: closes only without open meetings, then refuses new ones', async () => {
    const { id, candidate } = await book();
    const close = () => request('put', '/candidates/{id}/outcome', { path: { id: candidate.id }, body: { outcome: 'PASSED' } });
    await expect(close()).rejects.toMatchObject({ code: 'CANDIDATE_HAS_UPCOMING' });
    await request('post', '/meetings/{id}/cancel', { path: { id } });
    await expect(close()).resolves.toMatchObject({ outcome: 'PASSED' });
    await expect(book({ candidate: undefined, candidateId: candidate.id })).rejects.toMatchObject({ code: 'CANDIDATE_CLOSED' });
  });

  it('tells who is available, except for the meeting being edited', async () => {
    const { id, startAt, endAt } = await book({ interviewerIds: [ids.dan] });
    const availability = async (query = {}) =>
      Object.fromEntries((await request('get', '/interviewers', { query })).data.map((person) => [person.name, person.available]));
    expect(await availability()).toEqual({ Dan: null, 'Demo Recruiter': null, Mia: null, Ploy: null });
    expect(await availability({ startAt, endAt })).toMatchObject({ Dan: false, Mia: true });
    expect(await availability({ startAt, endAt, excludeMeetingId: id })).toMatchObject({ Dan: true });
  });

  it('R10: disabling an account ends its session on the next request', async () => {
    await request('patch', '/users/{id}', { path: { id: ids.dan }, body: { status: 'DISABLED' } });
    signInAs(ids.dan);
    await expect(request('get', '/auth/me')).resolves.toEqual({ user: null, permissions: [] });
    await expect(list()).rejects.toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
    await expect(request('post', '/auth/login', { body: { email: 'dan@example.com', password: MOCK_PASSWORD } })).rejects.toMatchObject({ status: 403, code: 'ACCOUNT_DISABLED' });
  });

  it('R11: manages others but not yourself', async () => {
    await expect(request('patch', '/users/{id}', { path: { id: ids.nok }, body: { status: 'ACTIVE', role: 'INTERVIEWER' } })).resolves.toMatchObject({ status: 'ACTIVE' });
    await expect(request('patch', '/users/{id}', { path: { id: ids.recruiter }, body: { status: 'DISABLED' } })).rejects.toMatchObject({ code: 'CANNOT_CHANGE_SELF' });
  });
});

describe('mock calendar (SPEC 8, GET /calendar)', () => {
  const period = (from: string, to: string) => request('get', '/calendar', { query: { from, to } });

  it('has the meetings of the user as an interviewer that overlap the period, not cancelled, by start time', async () => {
    signInAs(ids.dan);
    const { data } = await period(inDays(-30), inDays(15));
    expect(data.length).toBeGreaterThan(0);
    expect(data.every((meeting) => meeting.interviewers.some((person) => person.id === ids.dan))).toBe(true);
    expect(data.some((meeting) => meeting.status === 'CANCELLED')).toBe(false);
    const starts = data.map((meeting) => meeting.startAt);
    expect(starts).toEqual(starts.toSorted());
    // Ended ones too
    expect(data.some((meeting) => Date.parse(meeting.endAt) < Date.now())).toBe(true);
  });

  it('counts a meeting that only overlaps the edge of the period', async () => {
    signInAs(ids.dan);
    const [first] = (await period(inDays(-30), inDays(15))).data;
    if (!first) throw new Error('Dan has no meeting');
    const middle = new Date((Date.parse(first.startAt) + Date.parse(first.endAt)) / 2).toISOString();
    expect((await period(middle, inDays(15))).data[0]?.id).toBe(first.id);
    expect((await period(inDays(-40), first.startAt)).data.map(({ id }) => id)).not.toContain(first.id);
    expect((await period(first.endAt, inDays(15))).data.map(({ id }) => id)).not.toContain(first.id);
  });

  it('wants a period of at most 45 days that ends after it starts', async () => {
    await expect(period(inDays(0), inDays(46))).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
    await expect(period(inDays(1), inDays(1))).rejects.toMatchObject({ status: 400 });
    await expect(period('tomorrow', inDays(1))).rejects.toMatchObject({ status: 400 });
    await expect(period(inDays(0), inDays(45))).resolves.toHaveProperty('data');
  });
});
