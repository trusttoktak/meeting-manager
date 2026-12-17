import type { Prisma } from '../../generated/prisma/client.js';
import { toCandidate } from '../candidates/mapper.js';
import type { ActivityChange, ActivityResponse, FeedbackResponse, MeetingResponse } from './types.js';

/** Everything a Meeting response needs, without loading columns that must not leave the backend. */
export const meetingInclude = {
  candidate: true,
  interviewers: {
    select: { user: { select: { id: true, name: true, email: true } } },
    orderBy: [{ user: { name: 'asc' } }, { userId: 'asc' }],
  },
} satisfies Prisma.MeetingInclude;

export type MeetingRow = Prisma.MeetingGetPayload<{ include: typeof meetingInclude }>;

export const feedbackInclude = {
  author: { select: { id: true, name: true } },
} satisfies Prisma.FeedbackInclude;

export type FeedbackRow = Prisma.FeedbackGetPayload<{ include: typeof feedbackInclude }>;

export function toFeedback({ id, rating, comment, author, createdAt }: FeedbackRow): FeedbackResponse {
  return { id, rating, comment, author: { id: author.id, name: author.name }, createdAt: createdAt.toISOString() };
}

export const activityInclude = {
  actor: { select: { id: true, name: true } },
} satisfies Prisma.MeetingActivityInclude;

export type ActivityRow = Prisma.MeetingActivityGetPayload<{ include: typeof activityInclude }>;

export function toActivity({ id, action, createdAt, actor, changes }: ActivityRow): ActivityResponse {
  return {
    id,
    action,
    createdAt: createdAt.toISOString(),
    actor: { id: actor.id, name: actor.name },
    // Prisma only knows that this column is JSON. Nothing but `describeChanges` and the seed writes it.
    changes: changes as unknown as ActivityChange[],
  };
}

export function toMeeting(row: MeetingRow): MeetingResponse {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    startAt: row.startAt.toISOString(),
    endAt: row.endAt.toISOString(),
    status: row.status,
    type: row.type,
    candidate: toCandidate(row.candidate),
    interviewers: row.interviewers.map(({ user }) => ({ id: user.id, name: user.name, email: user.email })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
