import type { Candidate, Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { AppError, forbidden, notFound, validationError, type ErrorDetail } from '../../lib/errors.js';
import { hasPermission } from '../../lib/permissions.js';
import { containsText } from '../../lib/search.js';
import { isUniqueViolation, runTransaction, violatedExclusion } from '../../lib/transaction.js';
import type { SessionUser } from '../auth/types.js';
import { POSITION_LABELS, candidateExists, lockCandidate } from '../candidates/service.js';
import { toCalendarFile } from './calendar.js';
import {
  activityInclude,
  feedbackInclude,
  meetingInclude,
  toActivity,
  toFeedback,
  toMeeting,
  type MeetingRow,
} from './mapper.js';
import type { CalendarQuery, CreateMeetingInput, FeedbackInput, ListMeetingsQuery, UpdateMeetingInput } from './schema.js';
import type {
  ActivityChange,
  ActivityResponse,
  Booking,
  FeedbackResponse,
  MeetingListResponse,
  MeetingResponse,
} from './types.js';
import { meetingViews } from './views.js';

export async function listMeetings(
  db: PrismaClient,
  user: SessionUser,
  { view, status, q, mine, page, pageSize }: ListMeetingsQuery,
): Promise<MeetingListResponse> {
  const matches = containsText(q);
  const where: Prisma.MeetingWhereInput = {
    AND: [
      meetingViews[view].where(new Date()),
      status ? { status } : {},
      q ? { OR: [{ title: matches }, { candidate: { name: matches } }] } : {},
      mine ? { interviewers: { some: { userId: user.id } } } : {},
    ],
  };

  const total = await db.meeting.count({ where });
  const skip = (page - 1) * pageSize;
  // A page past the end is simply empty. Its offset could be too large for the database.
  const rows =
    skip < total
      ? await db.meeting.findMany({
          where,
          orderBy: meetingViews[view].orderBy,
          skip,
          take: pageSize,
          include: meetingInclude,
        })
      : [];
  return {
    data: rows.map(toMeeting),
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  };
}

/** The meetings that the user interviews in a period, ended ones included. The period is limited, so there are no pages. */
export async function listCalendarMeetings(
  db: PrismaClient,
  user: SessionUser,
  { from, to }: CalendarQuery,
): Promise<MeetingResponse[]> {
  const rows = await db.meeting.findMany({
    where: { ...overlapping({ startAt: from, endAt: to }), interviewers: { some: { userId: user.id } } },
    orderBy: [{ startAt: 'asc' }, { id: 'asc' }],
    include: meetingInclude,
  });
  return rows.map(toMeeting);
}

export async function getMeeting(db: PrismaClient, id: string): Promise<MeetingResponse> {
  const row = await db.meeting.findUnique({ where: { id }, include: meetingInclude });
  if (!row) throw notFound();
  return toMeeting(row);
}

export async function getCalendarFile(db: PrismaClient, id: string): Promise<string> {
  const meeting = await db.meeting.findUnique({ where: { id } });
  if (!meeting) throw notFound();
  checkNotCancelled(meeting);
  return toCalendarFile(meeting);
}

/** The latest 50 changes, newest first. */
export async function listActivity(db: PrismaClient, meetingId: string): Promise<ActivityResponse[]> {
  const meeting = await db.meeting.findUnique({
    where: { id: meetingId },
    select: {
      activities: { include: activityInclude, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 50 },
    },
  });
  if (!meeting) throw notFound();
  return meeting.activities.map(toActivity);
}

export async function createMeeting(
  db: PrismaClient,
  actor: SessionUser,
  input: CreateMeetingInput,
): Promise<MeetingResponse> {
  const { candidateId, candidate: newCandidate, interviewerIds, title, description, ...fields } = input;
  checkTimes(fields, { startChanged: true });

  try {
    return await saveBooking(db, async (tx, attempt) => {
      const existing = candidateId ? await lockCandidate(tx, candidateId) : null;
      // After waiting for the lock, so that the accounts are current, but before any 404 or 409 about the candidate.
      await checkInterviewers(tx, interviewerIds);
      const candidate = newCandidate ? await tx.candidate.create({ data: newCandidate }) : existing;
      if (!candidate) throw notFound();
      checkCandidateIsOpen(candidate);

      attempt({ candidateId: candidate.id, interviewerIds, startAt: fields.startAt, endAt: fields.endAt });
      const { id } = await tx.meeting.create({
        data: {
          ...fields,
          title: title || defaultTitle(candidate),
          description: description || null,
          candidateId: candidate.id,
          createdById: actor.id,
          activities: { create: { actorId: actor.id, action: 'CREATED' } },
        },
      });
      await addInterviewers(tx, { id, ...fields }, interviewerIds);
      return tx.meeting.findUniqueOrThrow({ where: { id }, include: meetingInclude });
    });
  } catch (error) {
    if (newCandidate && isUniqueViolation(error)) throw await candidateExists(db, newCandidate.email);
    throw error;
  }
}

/** An unknown id has to be reported before a broken body, so routes call this before they parse one. */
export async function checkMeetingExists(db: PrismaClient, id: string): Promise<void> {
  if ((await db.meeting.count({ where: { id } })) === 0) throw notFound();
}

export async function updateMeeting(
  db: PrismaClient,
  actor: SessionUser,
  id: string,
  input: UpdateMeetingInput,
): Promise<MeetingResponse> {
  const found = await db.meeting.findUnique({ where: { id }, select: { candidateId: true } });
  if (!found) throw notFound();

  return saveBooking(db, async (tx, attempt) => {
    // Always the candidate first and then the meeting, so that two requests never wait for each other.
    const candidate = await lockCandidate(tx, found.candidateId);
    const current = await lockMeeting(tx, id);
    if (!candidate) throw notFound();

    const currentIds = current.interviewers.map(({ user }) => user.id);
    const interviewerIds = input.interviewerIds ?? currentIds;
    const addedIds = interviewerIds.filter((userId) => !currentIds.includes(userId));
    const next = {
      title: input.title === undefined ? current.title : input.title || defaultTitle(candidate),
      description: input.description === undefined ? current.description : input.description || null,
      startAt: input.startAt ?? current.startAt,
      endAt: input.endAt ?? current.endAt,
      status: input.status ?? current.status,
      type: input.type ?? current.type,
    };
    const startChanged = next.startAt.getTime() !== current.startAt.getTime();
    const endChanged = next.endAt.getTime() !== current.endAt.getTime();

    checkTimes(next, { startChanged });
    await checkInterviewers(tx, addedIds);
    checkNotCancelled(current);
    if (startChanged || endChanged) checkCandidateIsOpen(candidate);

    const interviewersChanged = addedIds.length > 0 || interviewerIds.length < currentIds.length;
    if (!interviewersChanged && describeChanges(current, { ...current, ...next }).length === 0) return current;

    attempt({ meetingId: id, candidateId: candidate.id, interviewerIds, startAt: next.startAt, endAt: next.endAt });
    // This order matters: someone who is being removed must not cause an overlap at the new time.
    await tx.meetingInterviewer.deleteMany({ where: { meetingId: id, userId: { notIn: interviewerIds } } });
    await tx.meeting.update({ where: { id }, data: next });
    await addInterviewers(tx, { id, ...next }, addedIds);
    const updated = await tx.meeting.findUniqueOrThrow({ where: { id }, include: meetingInclude });

    const changes = describeChanges(current, updated).map((change) => ({ ...change }));
    await tx.meetingActivity.create({ data: { meetingId: id, actorId: actor.id, action: 'UPDATED', changes } });
    return updated;
  });
}

export function cancelMeeting(db: PrismaClient, actor: SessionUser, id: string): Promise<MeetingResponse> {
  return runTransaction(db, async (tx) => {
    const meeting = await lockMeeting(tx, id);
    checkNotCancelled(meeting);
    if (meeting.endAt <= new Date()) {
      throw new AppError(409, 'MEETING_ENDED', 'This meeting has already ended.');
    }
    const cancelled = await tx.meeting.update({
      where: { id },
      data: { status: 'CANCELLED', activities: { create: { actorId: actor.id, action: 'CANCELLED' } } },
      include: meetingInclude,
    });
    return toMeeting(cancelled);
  });
}

/** Interviewers, feedback and activity go with it through the cascading foreign keys. */
export async function deleteMeeting(db: PrismaClient, id: string): Promise<void> {
  const { count } = await db.meeting.deleteMany({ where: { id } });
  if (count === 0) throw notFound();
}

/** R9, before the body is parsed. `addFeedback` checks it again once the meeting is locked. */
export async function checkMayGiveFeedback(db: PrismaClient, user: SessionUser, meetingId: string): Promise<void> {
  if (hasPermission(user, 'feedback:create-any')) return;
  const interviews = await db.meetingInterviewer.count({ where: { meetingId, userId: user.id } });
  if (interviews === 0) throw forbidden();
}

export function addFeedback(
  db: PrismaClient,
  author: SessionUser,
  meetingId: string,
  input: FeedbackInput,
): Promise<FeedbackResponse> {
  return runTransaction(db, async (tx) => {
    const meeting = await lockMeeting(tx, meetingId);
    const isInterviewer = meeting.interviewers.some(({ user }) => user.id === author.id);
    if (!isInterviewer && !hasPermission(author, 'feedback:create-any')) throw forbidden();
    checkNotCancelled(meeting);
    if (meeting.startAt > new Date()) {
      throw new AppError(409, 'MEETING_NOT_STARTED', 'This meeting has not started yet.');
    }
    return toFeedback(
      await tx.feedback.create({ data: { ...input, meetingId, authorId: author.id }, include: feedbackInclude }),
    );
  });
}

/** Locks the row until the transaction ends, so that the rules are checked against a state that cannot change. */
async function lockMeeting(tx: Prisma.TransactionClient, id: string): Promise<MeetingRow> {
  await tx.$queryRaw`SELECT id FROM meetings WHERE id = ${id}::uuid FOR UPDATE`;
  const meeting = await tx.meeting.findUnique({ where: { id }, include: meetingInclude });
  if (!meeting) throw notFound();
  return meeting;
}

/** R4 */
function checkNotCancelled({ status }: Pick<MeetingRow, 'status'>): void {
  if (status === 'CANCELLED') throw new AppError(409, 'MEETING_CANCELLED', 'This meeting has been cancelled.');
}

function describeChanges(before: MeetingRow, after: MeetingRow): ActivityChange[] {
  const changes: ActivityChange[] = [];
  const [from, to] = [toMeeting(before), toMeeting(after)];
  for (const field of ['title', 'startAt', 'endAt', 'status', 'type'] as const) {
    if (from[field] !== to[field]) changes.push({ field, from: from[field], to: to[field] });
  }
  if (from.description !== to.description) changes.push({ field: 'description', from: null, to: null });

  const ids = (meeting: MeetingResponse) => meeting.interviewers.map(({ id }) => id).join();
  const names = (meeting: MeetingResponse) => meeting.interviewers.map(({ name }) => name);
  if (ids(from) !== ids(to)) changes.push({ field: 'interviewers', from: names(from), to: names(to) });
  return changes;
}

const defaultTitle = ({ name, position }: Candidate) => `${name} – ${POSITION_LABELS[position]}`;

/** R1 and R2 */
function checkTimes({ startAt, endAt }: { startAt: Date; endAt: Date }, { startChanged }: { startChanged: boolean }) {
  const details: ErrorDetail[] = [];
  if (startChanged && startAt <= new Date()) {
    details.push({ field: 'startAt', message: 'Start time must be in the future.' });
  }
  if (endAt <= startAt) {
    details.push({ field: 'endAt', message: 'End time must be after start time.' });
  }
  if (details.length > 0) throw validationError(details);
}

async function checkInterviewers(db: Prisma.TransactionClient, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const users = await db.user.findMany({
    where: { id: { in: ids } },
    select: { name: true, status: true },
    orderBy: { name: 'asc' },
  });
  const problems = users
    .filter((user) => user.status !== 'ACTIVE')
    .map((user) => `${user.name} does not have an active account.`);
  if (users.length < ids.length) problems.push('Some interviewers do not exist.');
  if (problems.length > 0) throw validationError(problems.map((message) => ({ field: 'interviewerIds', message })));
}

/** R12 */
function checkCandidateIsOpen({ outcome }: Candidate): void {
  if (outcome !== 'IN_PROGRESS') {
    throw new AppError(409, 'CANDIDATE_CLOSED', 'This candidate already has a final outcome.');
  }
}

async function addInterviewers(
  tx: Prisma.TransactionClient,
  meeting: Pick<MeetingRow, 'id' | 'startAt' | 'endAt' | 'status'>,
  userIds: string[],
): Promise<void> {
  const { id: meetingId, startAt, endAt, status } = meeting;
  await tx.meetingInterviewer.createMany({
    // The same order everywhere makes deadlocks between simultaneous bookings less likely.
    data: userIds.toSorted().map((userId) => ({ meetingId, userId, startAt, endAt, status })),
  });
}

/**
 * Runs a transaction that may break R3 or R8, and turns that into a 409 with the names of the busy people.
 * The names are looked up after the rollback, because a failed transaction cannot run any more queries.
 */
async function saveBooking(
  db: PrismaClient,
  work: (tx: Prisma.TransactionClient, attempt: (booking: Booking) => void) => Promise<MeetingRow>,
): Promise<MeetingResponse> {
  let booking: Booking | undefined;
  try {
    const row = await runTransaction(db, (tx) =>
      work(tx, (attempted) => {
        booking = attempted;
      }),
    );
    return toMeeting(row);
  } catch (error) {
    const constraint = violatedExclusion(error);
    if (booking && constraint === 'meetings_no_overlap') throw await candidateOverlap(db, booking);
    if (booking && constraint === 'interviewers_no_overlap') throw await interviewerOverlap(db, booking);
    throw error;
  }
}

/** Meetings at the same time that still count. Meetings that only touch each other do not overlap. */
export const overlapping = ({ startAt, endAt }: Pick<Booking, 'startAt' | 'endAt'>) =>
  ({ status: { not: 'CANCELLED' }, startAt: { lt: endAt }, endAt: { gt: startAt } }) as const;

export async function candidateOverlap(db: PrismaClient, booking: Booking): Promise<AppError> {
  const conflict = await db.meeting.findFirst({
    where: { ...overlapping(booking), candidateId: booking.candidateId, id: { not: booking.meetingId } },
    select: { candidate: { select: { name: true } } },
  });
  return new AppError(409, 'CANDIDATE_OVERLAP', 'This candidate already has a meeting at this time.', {
    details: busyDetails(conflict ? [`${conflict.candidate.name} already has a meeting at this time.`] : []),
  });
}

export async function interviewerOverlap(db: PrismaClient, booking: Booking): Promise<AppError> {
  const busy = await db.user.findMany({
    where: {
      id: { in: booking.interviewerIds },
      interviews: { some: { ...overlapping(booking), meetingId: { not: booking.meetingId } } },
    },
    select: { name: true },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  });
  return new AppError(409, 'INTERVIEWER_OVERLAP', 'Some interviewers are busy at this time.', {
    details: busyDetails(busy.map(({ name }) => `${name} is busy at this time.`)),
  });
}

/** Left out when the other meeting was cancelled or deleted in the meantime, so that nobody can be named. */
function busyDetails(messages: string[]): ErrorDetail[] | undefined {
  return messages.length > 0 ? messages.map((message) => ({ field: 'startAt', message })) : undefined;
}
