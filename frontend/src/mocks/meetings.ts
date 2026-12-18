import { HttpResponse } from 'msw/http';
import type { Activity, Candidate, CandidateDetail, Feedback, FeedbackInput, Meeting, MeetingCreateInput, MeetingUpdateInput, User } from '../api/types';
import { EMAIL } from '../features/auth/rules';
import { candidateHeading } from '../features/candidates/labels';
import { db, newId } from './db';
import { forbidden, invalid, MockError, notFound, secured } from './http';
import type { Context, Details, MeetingRow } from './types';

/** Meetings of the mock API, with rules R1-R9, R12 and R14 of SPEC 5. */

export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function find<T extends { id: string }>(rows: T[], id: string) {
  const row = rows.find((item) => item.id === id);
  if (!row) throw notFound();
  return row;
}

const hasEnded = (meeting: MeetingRow) => Date.parse(meeting.endAt) <= Date.now();
export const isUpcoming = (meeting: MeetingRow) => meeting.status !== 'CANCELLED' && !hasEnded(meeting);

export const overlaps = (meeting: MeetingRow, startAt: string, endAt: string) =>
  meeting.status !== 'CANCELLED' &&
  Date.parse(meeting.startAt) < Date.parse(endAt) &&
  Date.parse(startAt) < Date.parse(meeting.endAt);

function toMeeting(row: MeetingRow): Meeting {
  const { id, title, description, startAt, endAt, status, type, createdAt, updatedAt } = row;
  return {
    id, title, description, startAt, endAt, status, type, createdAt, updatedAt,
    candidate: find(db.candidates, row.candidateId),
    interviewers: row.interviewerIds
      .map((userId) => find(db.users, userId))
      .map((user) => ({ id: user.id, name: user.name, email: user.email }))
      .sort(byName),
  };
}

function inView(view: string, rows: MeetingRow[]) {
  const direction = view === 'history' ? -1 : 1;
  return rows
    .filter((meeting) => isUpcoming(meeting) === (view !== 'history'))
    .sort((a, b) => direction * (a.startAt.localeCompare(b.startAt) || a.id.localeCompare(b.id)));
}

export function toDetail(candidate: Candidate): CandidateDetail {
  const rows = db.meetings.filter((meeting) => meeting.candidateId === candidate.id);
  const withFeedback = (row: MeetingRow) => ({ ...toMeeting(row), feedback: row.feedback });
  return {
    ...candidate,
    notes: db.notes
      .filter((note) => note.candidateId === candidate.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(({ authorId, body, updatedAt }) => ({ author: { id: authorId, name: find(db.users, authorId).name }, body, updatedAt })),
    upcomingMeetings: inView('upcoming', rows).map(withFeedback),
    history: inView('history', rows).map(withFeedback),
  };
}

export const checkLength = (field: string, value: string | undefined, max: number): Details =>
  value !== undefined && value.trim().length > max ? [{ field, message: `Use at most ${max} characters.` }] : [];

export function checkPerson(input: { name?: string; email?: string }, prefix = ''): Details {
  const details: Details = [];
  if (input.name !== undefined && !input.name.trim()) details.push({ field: `${prefix}name`, message: 'Name is required.' });
  // The same check as the forms, as the API checks every email the same way
  if (input.email !== undefined && !EMAIL.test(input.email.trim())) {
    details.push({ field: `${prefix}email`, message: 'Enter a valid email address.' });
  }
  return [...details, ...checkLength(`${prefix}name`, input.name, 100), ...checkLength(`${prefix}email`, input.email, 254)];
}

/** R14 */
export function checkEmailIsFree(email: string, exceptId?: string) {
  const candidate = db.candidates.find((item) => item.email === normalizeEmail(email) && item.id !== exceptId);
  if (candidate) throw new MockError(409, 'CANDIDATE_EXISTS', 'A candidate with this email already exists.', { candidate });
}

const checkTexts = (input: { title?: string; description?: string }): Details => [
  ...checkLength('title', input.title, 200),
  ...checkLength('description', input.description, 5000),
];

/** R1, and R2 unless the start time is the stored one. */
function checkTimes(startAt: string, endAt: string, stored?: MeetingRow): Details {
  if (Date.parse(endAt) <= Date.parse(startAt)) return [{ field: 'endAt', message: 'End time must be after start time.' }];
  const moved = !stored || Date.parse(stored.startAt) !== Date.parse(startAt);
  return moved && Date.parse(startAt) <= Date.now() ? [{ field: 'startAt', message: 'Start time must be in the future.' }] : [];
}

function checkInterviewers(interviewerIds: string[], stored: string[] = []): Details {
  const field = 'interviewerIds';
  if (interviewerIds.length > 10) return [{ field, message: 'Choose up to 10 interviewers.' }];
  if (new Set(interviewerIds).size !== interviewerIds.length) return [{ field, message: 'An interviewer is listed twice.' }];
  return interviewerIds.flatMap((id) => {
    const user = db.users.find((item) => item.id === id);
    if (!user) return [{ field, message: 'This interviewer does not exist.' }];
    const allowed = user.status === 'ACTIVE' || stored.includes(id);
    return allowed ? [] : [{ field, message: `${user.name} cannot be picked as an interviewer.` }];
  });
}

/** R3 and R8 */
function checkOverlap(candidate: Candidate, interviewerIds: string[], startAt: string, endAt: string, exceptId?: string) {
  const busy = db.meetings.filter((meeting) => meeting.id !== exceptId && overlaps(meeting, startAt, endAt));
  if (busy.some((meeting) => meeting.candidateId === candidate.id)) {
    throw new MockError(409, 'CANDIDATE_OVERLAP', 'This candidate already has a meeting at this time.', {
      details: [{ field: 'startAt', message: `${candidate.name} already has a meeting at this time.` }],
    });
  }
  const people = db.users
    .filter((user) => interviewerIds.includes(user.id) && busy.some((meeting) => meeting.interviewerIds.includes(user.id)))
    .sort(byName);
  if (people.length > 0) {
    throw new MockError(409, 'INTERVIEWER_OVERLAP', 'Some interviewers are busy at this time.', {
      details: people.map((user) => ({ field: 'startAt', message: `${user.name} is busy at this time.` })),
    });
  }
}

const closed = () => new MockError(409, 'CANDIDATE_CLOSED', 'This candidate already has a final outcome.');
const cancelled = () => new MockError(409, 'MEETING_CANCELLED', 'This meeting has been cancelled.');
const utc = (value: string) => new Date(value).toISOString();

function log(meeting: MeetingRow, user: User, action: Activity['action'], changes: Activity['changes'] = []) {
  const createdAt = new Date().toISOString();
  meeting.updatedAt = createdAt;
  meeting.activity.unshift({ id: newId(), action, createdAt, actor: { id: user.id, name: user.name }, changes });
}

function listMeetings({ query, user }: Context) {
  const page = Number(query.get('page') ?? 1);
  const pageSize = Number(query.get('pageSize') ?? 10);
  const q = query.get('q')?.trim().toLowerCase() ?? '';
  const status = query.get('status');
  const rows = inView(query.get('view') ?? 'upcoming', db.meetings).filter(
    (meeting) =>
      (!status || meeting.status === status) &&
      (query.get('mine') !== 'true' || meeting.interviewerIds.includes(user.id)) &&
      (meeting.title.toLowerCase().includes(q) || find(db.candidates, meeting.candidateId).name.toLowerCase().includes(q)),
  );
  return {
    data: rows.slice((page - 1) * pageSize, page * pageSize).map(toMeeting),
    pagination: { page, pageSize, total: rows.length, totalPages: Math.ceil(rows.length / pageSize) },
  };
}

/** A calendar grid shows at most 6 weeks (SPEC 8, GET /calendar). */
const MAX_PERIOD = 45 * 24 * 3_600_000;

function listCalendar({ query, user }: Context) {
  const from = query.get('from') ?? '';
  const to = query.get('to') ?? '';
  const start = Date.parse(from);
  const end = Date.parse(to);
  const details: Details = [];
  if (Number.isNaN(start)) details.push({ field: 'from', message: 'Enter a valid date and time.' });
  if (Number.isNaN(end)) details.push({ field: 'to', message: 'Enter a valid date and time.' });
  else if (!Number.isNaN(start) && (end <= start || end - start > MAX_PERIOD)) {
    details.push({ field: 'to', message: 'Must be after from, and at most 45 days later.' });
  }
  if (details.length > 0) throw invalid(details);
  const rows = db.meetings
    .filter((meeting) => meeting.interviewerIds.includes(user.id) && overlaps(meeting, from, to))
    .sort((a, b) => a.startAt.localeCompare(b.startAt) || a.id.localeCompare(b.id));
  return { data: rows.map(toMeeting) };
}

async function createMeeting({ body, user }: Context) {
  const input = await body<MeetingCreateInput>();
  const interviewerIds = input.interviewerIds ?? [];
  const fresh = 'candidate' in input ? input.candidate : null;

  const details = [
    ...(fresh ? checkPerson(fresh, 'candidate.') : []),
    ...checkTexts(input),
    ...checkTimes(input.startAt, input.endAt),
    ...checkInterviewers(interviewerIds),
  ];
  if (details.length > 0) throw invalid(details);

  let candidate: Candidate;
  if ('candidate' in input) {
    checkEmailIsFree(input.candidate.email);
    candidate = {
      id: newId(),
      name: input.candidate.name.trim(),
      email: normalizeEmail(input.candidate.email),
      position: input.candidate.position,
      outcome: 'IN_PROGRESS',
    };
  } else {
    candidate = find(db.candidates, input.candidateId);
    if (candidate.outcome !== 'IN_PROGRESS') throw closed();
  }
  checkOverlap(candidate, interviewerIds, input.startAt, input.endAt);

  const now = new Date().toISOString();
  const meeting: MeetingRow = {
    id: newId(),
    title: input.title?.trim() || candidateHeading(candidate),
    description: input.description?.trim() || null,
    startAt: utc(input.startAt),
    endAt: utc(input.endAt),
    status: input.status ?? 'PENDING',
    type: input.type,
    createdAt: now,
    updatedAt: now,
    candidateId: candidate.id,
    interviewerIds,
    feedback: [],
    activity: [],
  };
  if (fresh) db.candidates.push(candidate);
  db.meetings.push(meeting);
  log(meeting, user, 'CREATED');
  return HttpResponse.json<Meeting>(toMeeting(meeting), { status: 201 });
}

function diff(before: Meeting, after: Meeting) {
  const changes: Activity['changes'] = [];
  for (const field of ['title', 'description', 'startAt', 'endAt', 'status', 'type'] as const) {
    if (before[field] === after[field]) continue;
    // The text of the notes is never part of the history.
    changes.push(field === 'description' ? { field, from: null, to: null } : { field, from: before[field], to: after[field] });
  }
  const names = (meeting: Meeting) => meeting.interviewers.map((person) => person.name);
  const people = (meeting: Meeting) => meeting.interviewers.map((person) => person.id).join();
  if (people(before) !== people(after)) changes.push({ field: 'interviewers', from: names(before), to: names(after) });
  return changes;
}

async function updateMeeting({ body, id, user }: Context) {
  const input = await body<MeetingUpdateInput>();
  if (Object.keys(input).length === 0) throw invalid([]);
  const meeting = find(db.meetings, id);
  if (meeting.status === 'CANCELLED') throw cancelled();

  const candidate = find(db.candidates, meeting.candidateId);
  const startAt = utc(input.startAt ?? meeting.startAt);
  const endAt = utc(input.endAt ?? meeting.endAt);
  const interviewerIds = input.interviewerIds ?? meeting.interviewerIds;

  const details = [
    ...checkTexts(input),
    ...checkTimes(startAt, endAt, meeting),
    ...checkInterviewers(interviewerIds, meeting.interviewerIds),
  ];
  if (details.length > 0) throw invalid(details);
  const moved = startAt !== meeting.startAt || endAt !== meeting.endAt;
  if (moved && candidate.outcome !== 'IN_PROGRESS') throw closed();
  checkOverlap(candidate, interviewerIds, startAt, endAt, meeting.id);

  const before = toMeeting(meeting);
  if (input.title !== undefined) meeting.title = input.title.trim() || candidateHeading(candidate);
  if (input.description !== undefined) meeting.description = input.description.trim() || null;
  meeting.startAt = startAt;
  meeting.endAt = endAt;
  meeting.status = input.status ?? meeting.status;
  meeting.type = input.type ?? meeting.type;
  meeting.interviewerIds = interviewerIds;

  const changes = diff(before, toMeeting(meeting));
  if (changes.length > 0) log(meeting, user, 'UPDATED', changes);
  return toMeeting(meeting);
}

function cancelMeeting({ id, user }: Context) {
  const meeting = find(db.meetings, id);
  if (meeting.status === 'CANCELLED') throw cancelled();
  if (hasEnded(meeting)) throw new MockError(409, 'MEETING_ENDED', 'This meeting has already ended.');
  meeting.status = 'CANCELLED';
  log(meeting, user, 'CANCELLED');
  return toMeeting(meeting);
}

async function addFeedback({ body, can, id, user }: Context) {
  const input = await body<FeedbackInput>();
  const meeting = find(db.meetings, id);
  if (!can('feedback:create-any') && !meeting.interviewerIds.includes(user.id)) throw forbidden();
  const details = checkLength('comment', input.comment, 5000);
  if (!input.comment.trim()) details.push({ field: 'comment', message: 'Comment is required.' });
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    details.push({ field: 'rating', message: 'Choose a rating from 1 to 5.' });
  }
  if (details.length > 0) throw invalid(details);
  if (meeting.status === 'CANCELLED') throw cancelled();
  if (Date.parse(meeting.startAt) > Date.now()) throw new MockError(409, 'MEETING_NOT_STARTED', 'This meeting has not started yet.');
  const feedback = {
    id: newId(),
    rating: input.rating,
    comment: input.comment.trim(),
    author: { id: user.id, name: user.name },
    createdAt: new Date().toISOString(),
  };
  meeting.feedback.unshift(feedback);
  return HttpResponse.json<Feedback>(feedback, { status: 201 });
}

function calendarFile({ id }: Context) {
  const meeting = find(db.meetings, id);
  if (meeting.status === 'CANCELLED') throw cancelled();
  const stamp = (value: string) => value.replace(/[-:]|\.\d{3}/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mock//EN',
    'BEGIN:VEVENT',
    `UID:${meeting.id}`,
    `DTSTAMP:${stamp(meeting.updatedAt)}`,
    `DTSTART:${stamp(meeting.startAt)}`,
    `DTEND:${stamp(meeting.endAt)}`,
    `SUMMARY:${meeting.title.replace(/[\\;,]/g, '\\$&')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return new HttpResponse<string>(`${lines.join('\r\n')}\r\n`, {
    headers: { 'Content-Type': 'text/calendar', 'Content-Disposition': 'attachment; filename="meeting.ics"' },
  });
}

export const meetingHandlers = [
  secured('get', '/meetings', 'meeting:read', listMeetings),
  secured('post', '/meetings', 'meeting:create', createMeeting),
  secured('get', '/meetings/{id}', 'meeting:read', ({ id }) => toMeeting(find(db.meetings, id))),
  secured('patch', '/meetings/{id}', 'meeting:update', updateMeeting),
  secured('delete', '/meetings/{id}', 'meeting:delete', ({ id }): undefined => {
    db.meetings.splice(db.meetings.indexOf(find(db.meetings, id)), 1);
  }),
  secured('post', '/meetings/{id}/cancel', 'meeting:cancel', cancelMeeting),
  secured('get', '/meetings/{id}/activity', 'meeting:read', ({ id }) => ({ data: find(db.meetings, id).activity.slice(0, 50) })),
  secured('get', '/meetings/{id}/ics', 'meeting:read', calendarFile),
  secured('get', '/calendar', 'meeting:read', listCalendar),
  secured('post', '/meetings/{id}/feedback', 'feedback:create', addFeedback),
];
