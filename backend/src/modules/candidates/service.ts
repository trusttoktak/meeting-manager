import type { Candidate, Position, Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { AppError, notFound } from '../../lib/errors.js';
import { containsText } from '../../lib/search.js';
import { TRANSACTION_LIMITS, isUniqueViolation, runTransaction } from '../../lib/transaction.js';
import type { SessionUser } from '../auth/types.js';
import { feedbackInclude, meetingInclude, toFeedback, toMeeting } from '../meetings/mapper.js';
import { meetingViews } from '../meetings/views.js';
import { toCandidate } from './mapper.js';
import type { NoteInput, OutcomeInput, SearchCandidatesQuery, UpdateCandidateInput } from './schema.js';
import type { CandidateDetailResponse, CandidateSummary } from './types.js';

/** The names used on screen and in generated meeting titles. */
export const POSITION_LABELS: Record<Position, string> = {
  SOFTWARE_ENGINEER: 'Software Engineer',
  BACKEND_ENGINEER: 'Backend Engineer',
  FRONTEND_ENGINEER: 'Frontend Engineer',
  FULLSTACK_ENGINEER: 'Full Stack Engineer',
  QA_ENGINEER: 'QA Engineer',
  DEVOPS_ENGINEER: 'DevOps Engineer',
};

/** Locks the row until the transaction ends, so that nobody can close the candidate meanwhile (R12, R13). */
export async function lockCandidate(tx: Prisma.TransactionClient, id: string): Promise<Candidate | null> {
  await tx.$queryRaw`SELECT id FROM candidates WHERE id = ${id}::uuid FOR UPDATE`;
  return tx.candidate.findUnique({ where: { id } });
}

/** R14. Call it after the unique constraint on the email has rejected a write, outside that transaction. */
export async function candidateExists(db: PrismaClient, email: string): Promise<AppError> {
  const existing = await db.candidate.findUnique({ where: { email } });
  return new AppError(409, 'CANDIDATE_EXISTS', 'A candidate with this email already exists.', {
    candidate: existing ? toCandidate(existing) : undefined,
  });
}

/** For the autocomplete. Candidates with a closed outcome are included. */
export async function searchCandidates(db: PrismaClient, { q }: SearchCandidatesQuery): Promise<CandidateSummary[]> {
  const matches = containsText(q);
  const candidates = await db.candidate.findMany({
    where: q ? { OR: [{ name: matches }, { email: matches }] } : {},
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    take: 10,
  });
  return candidates.map(toCandidate);
}

const meetingWithFeedbackInclude = {
  ...meetingInclude,
  feedback: { include: feedbackInclude, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] },
} satisfies Prisma.MeetingInclude;

type MeetingWithFeedbackRow = Prisma.MeetingGetPayload<{ include: typeof meetingWithFeedbackInclude }>;

const toMeetingWithFeedback = (row: MeetingWithFeedbackRow) => ({
  ...toMeeting(row),
  feedback: row.feedback.map(toFeedback),
});

export async function getCandidate(db: PrismaClient, id: string): Promise<CandidateDetailResponse> {
  const now = new Date();
  const meetingsIn = (view: keyof typeof meetingViews) =>
    db.meeting.findMany({
      where: { candidateId: id, ...meetingViews[view].where(now) },
      orderBy: meetingViews[view].orderBy,
      include: meetingWithFeedbackInclude,
    });
  // One snapshot, so that a meeting that is being cancelled shows up in exactly one of the two lists.
  const [candidate, upcoming, history] = await db.$transaction(
    [
      db.candidate.findUnique({
        where: { id },
        include: {
          notes: {
            include: { author: { select: { id: true, name: true } } },
            orderBy: [{ updatedAt: 'desc' }, { authorId: 'asc' }],
          },
        },
      }),
      meetingsIn('upcoming'),
      meetingsIn('history'),
    ],
    { ...TRANSACTION_LIMITS, isolationLevel: 'RepeatableRead' },
  );
  if (!candidate) throw notFound();
  return {
    ...toCandidate(candidate),
    notes: candidate.notes.map(({ author, body, updatedAt }) => ({
      author: { id: author.id, name: author.name },
      body,
      updatedAt: updatedAt.toISOString(),
    })),
    upcomingMeetings: upcoming.map(toMeetingWithFeedback),
    history: history.map(toMeetingWithFeedback),
  };
}

/** An unknown id has to be reported before a broken body, so routes call this before they parse one. */
export async function checkCandidateId(db: PrismaClient, id: string): Promise<void> {
  if ((await db.candidate.count({ where: { id } })) === 0) throw notFound();
}

export async function updateCandidate(
  db: PrismaClient,
  id: string,
  input: UpdateCandidateInput,
): Promise<CandidateDetailResponse> {
  try {
    await db.candidate.update({ where: { id }, data: input });
  } catch (error) {
    if (input.email && isUniqueViolation(error)) throw await candidateExists(db, input.email);
    throw error;
  }
  return getCandidate(db, id);
}

/** Everyone has at most one note per candidate and can only change their own. */
export async function saveNote(
  db: PrismaClient,
  author: SessionUser,
  candidateId: string,
  { body }: NoteInput,
): Promise<CandidateDetailResponse> {
  const key = { candidateId, authorId: author.id };
  if (body) {
    await db.candidateNote.upsert({
      where: { candidateId_authorId: key },
      create: { ...key, body },
      update: { body },
    });
  } else {
    await db.candidateNote.deleteMany({ where: key });
  }
  return getCandidate(db, candidateId);
}

/** Reopening is always allowed. Bookings lock the same row, so none can slip in between the check and the change. */
export async function setOutcome(
  db: PrismaClient,
  id: string,
  { outcome }: OutcomeInput,
): Promise<CandidateDetailResponse> {
  await runTransaction(db, async (tx) => {
    await lockCandidate(tx, id);
    // R13
    if (outcome !== 'IN_PROGRESS') {
      const upcoming = await tx.meeting.count({
        where: { candidateId: id, ...meetingViews.upcoming.where(new Date()) },
      });
      if (upcoming > 0) {
        throw new AppError(409, 'CANDIDATE_HAS_UPCOMING', 'This candidate still has upcoming meetings.');
      }
    }
    await tx.candidate.update({ where: { id }, data: { outcome } });
  });
  return getCandidate(db, id);
}
