import { HttpResponse } from 'msw/http';
import type { Candidate, CandidateUpdateInput, Interviewer, LoginInput, RegisterInput, Session, User, UserUpdateInput } from '../api/types';
import { db, newId } from './db';
import { invalid, MockError, open, permissions, secured, withOrWithoutSession } from './http';
import type { Context } from './types';
import { byName, checkEmailIsFree, checkLength, checkPerson, find, isUpcoming, meetingHandlers, normalizeEmail, overlaps, toDetail } from './meetings';

/** A stand-in for the backend that follows openapi.yaml and the rules of SPEC 5. */

const passwordPattern = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%^&*_.?-])[A-Za-z0-9!@#$%^&*_.?-]{8,16}$/;

const toSession = (user: User): Session => ({
  user: { id: user.id, name: user.name, email: user.email, role: user.role },
  permissions: permissions[user.role],
});

async function register({ body }: Pick<Context, 'body'>) {
  const input = await body<RegisterInput>();
  const details = checkPerson(input);
  if (!passwordPattern.test(input.password)) {
    details.push({ field: 'password', message: 'This password does not meet the rules.' });
  } else if (input.password.toLowerCase() === 'password1!') {
    details.push({ field: 'password', message: 'This password is too easy to guess' });
  }
  if (details.length > 0) throw invalid(details);
  const email = normalizeEmail(input.email);
  if (db.users.some((user) => user.email === email)) throw new MockError(409, 'EMAIL_TAKEN', 'This email already has an account.');
  db.users.push({ id: newId(), name: input.name.trim(), email, role: 'INTERVIEWER', status: 'PENDING', createdAt: new Date().toISOString() });
  db.passwords.set(email, input.password);
  return HttpResponse.json<{ status: 'PENDING' }>({ status: 'PENDING' }, { status: 201 });
}

/** R10 */
async function login({ body }: Pick<Context, 'body'>) {
  const input = await body<LoginInput>();
  const email = normalizeEmail(input.email);
  const user = db.users.find((item) => item.email === email);
  if (!user || db.passwords.get(email) !== input.password) throw new MockError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
  if (user.status === 'PENDING') throw new MockError(403, 'ACCOUNT_PENDING', 'Your account is waiting for approval.');
  if (user.status === 'DISABLED') throw new MockError(403, 'ACCOUNT_DISABLED', 'Your account has been disabled.');
  db.sessionUserId = user.id;
  return HttpResponse.json<Session>(toSession(user), { headers: { 'Set-Cookie': `session=${user.id}; Path=/; SameSite=Lax` } });
}

function logout() {
  db.sessionUserId = null;
  return new HttpResponse<undefined>(null, { status: 204, headers: { 'Set-Cookie': 'session=; Path=/; Max-Age=0' } });
}

function searchCandidates({ query }: Context) {
  const q = query.get('q')?.trim().toLowerCase() ?? '';
  const data = db.candidates.filter((item) => item.name.toLowerCase().includes(q) || item.email.includes(q));
  return { data: data.sort(byName).slice(0, 10) };
}

async function updateCandidate({ body, id }: Context) {
  const input = await body<CandidateUpdateInput>();
  const details = checkPerson(input);
  if (details.length > 0 || Object.keys(input).length === 0) throw invalid(details);
  const candidate = find(db.candidates, id);
  if (input.email !== undefined) {
    checkEmailIsFree(input.email, id);
    candidate.email = normalizeEmail(input.email);
  }
  if (input.name !== undefined) candidate.name = input.name.trim();
  candidate.position = input.position ?? candidate.position;
  return toDetail(candidate);
}

async function saveNote({ body, id, user }: Context) {
  const text = (await body<{ body: string }>()).body.trim();
  const details = checkLength('body', text, 5000);
  if (details.length > 0) throw invalid(details);
  const candidate = find(db.candidates, id);
  db.notes = db.notes.filter((note) => note.candidateId !== id || note.authorId !== user.id);
  if (text) db.notes.push({ candidateId: id, authorId: user.id, body: text, updatedAt: new Date().toISOString() });
  return toDetail(candidate);
}

/** R13 */
async function setOutcome({ body, id }: Context) {
  const { outcome } = await body<Pick<Candidate, 'outcome'>>();
  const candidate = find(db.candidates, id);
  if (outcome !== 'IN_PROGRESS' && db.meetings.some((meeting) => meeting.candidateId === id && isUpcoming(meeting))) {
    throw new MockError(409, 'CANDIDATE_HAS_UPCOMING', 'This candidate still has meetings that have not ended.');
  }
  candidate.outcome = outcome;
  return toDetail(candidate);
}

function listInterviewers({ query }: Context) {
  const startAt = query.get('startAt');
  const endAt = query.get('endAt');
  if (!startAt !== !endAt) throw invalid([{ field: startAt ? 'endAt' : 'startAt', message: 'Send both times.' }]);
  if (startAt && endAt && Date.parse(endAt) <= Date.parse(startAt)) {
    throw invalid([{ field: 'endAt', message: 'End time must be after start time.' }]);
  }
  const others = db.meetings.filter((meeting) => meeting.id !== query.get('excludeMeetingId'));
  const isFree = (userId: string) =>
    startAt && endAt ? !others.some((meeting) => meeting.interviewerIds.includes(userId) && overlaps(meeting, startAt, endAt)) : null;
  const data = db.users
    .filter((user) => user.status === 'ACTIVE')
    .sort(byName)
    .map(({ id, name, email, role }): Interviewer => ({ id, name, email, role, available: isFree(id) }));
  return { data };
}

/** R11 */
async function updateUser({ body, id, user }: Context) {
  const input = await body<UserUpdateInput>();
  if (Object.keys(input).length === 0) throw invalid([]);
  const target = find(db.users, id);
  if (target.id === user.id) throw new MockError(409, 'CANNOT_CHANGE_SELF', 'You cannot change your own account.');
  return Object.assign(target, input);
}

export const handlers = [
  open('get', '/health', () => ({ status: 'ok' })),
  open('post', '/auth/register', register),
  open('post', '/auth/login', login),
  open('post', '/auth/logout', logout),
  // No session is an answer, not a 401 (SPEC 8)
  withOrWithoutSession('get', '/auth/me', (user) => (user ? toSession(user) : { user: null, permissions: [] })),
  ...meetingHandlers,
  secured('get', '/candidates', 'candidate:read', searchCandidates),
  secured('get', '/candidates/{id}', 'candidate:read', ({ id }) => toDetail(find(db.candidates, id))),
  secured('patch', '/candidates/{id}', 'candidate:update', updateCandidate),
  secured('put', '/candidates/{id}/notes', 'candidate:update-notes', saveNote),
  secured('put', '/candidates/{id}/outcome', 'candidate:update-outcome', setOutcome),
  secured('get', '/interviewers', 'meeting:create', listInterviewers),
  secured('get', '/users', 'user:manage', () => ({ data: db.users.toSorted((a, b) => a.createdAt.localeCompare(b.createdAt)) })),
  secured('patch', '/users/{id}', 'user:manage', updateUser),
];
