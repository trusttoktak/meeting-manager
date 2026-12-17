import { z } from 'zod';
import { MeetingStatus, MeetingType } from '../../generated/prisma/enums.js';
import { changesSchema, dateTimeField, idField, requiredText, text } from '../../lib/fields.js';
import { candidateSchema } from '../candidates/schema.js';

const interviewerIds = z
  .array(idField('Choose interviewers from the list.'), 'Choose interviewers from the list.')
  .max(10, 'Choose at most 10 interviewers.')
  .refine((ids) => new Set(ids).size === ids.length, 'Choose each interviewer only once.');

const meetingFields = {
  title: text(200),
  description: text(5000),
  startAt: dateTimeField,
  endAt: dateTimeField,
  // Cancelling has its own endpoint.
  status: z.enum(['PENDING', 'CONFIRMED'], 'Choose Pending or Confirmed.'),
  type: z.enum(MeetingType, 'Choose a meeting type.'),
  interviewerIds,
};

export const createMeetingSchema = z
  .strictObject({
    ...meetingFields,
    title: meetingFields.title.default(''),
    description: meetingFields.description.default(''),
    status: meetingFields.status.default('PENDING'),
    interviewerIds: interviewerIds.default([]),
    candidateId: idField('Choose a candidate from the list.').optional(),
    candidate: candidateSchema.optional(),
  })
  .refine((input) => (input.candidateId === undefined) !== (input.candidate === undefined), {
    path: ['candidate'],
    message: 'Choose an existing candidate or enter a new one.',
  });

export type CreateMeetingInput = z.infer<typeof createMeetingSchema>;

export const updateMeetingSchema = changesSchema(meetingFields);

export type UpdateMeetingInput = z.infer<typeof updateMeetingSchema>;

const wholeNumber = (message: string) => z.string(message).regex(/^\d+$/, message).transform(Number).pipe(z.int(message).min(1, message));

export const listMeetingsSchema = z.object({
  view: z.enum(['upcoming', 'history'], 'Choose upcoming or history.').default('upcoming'),
  status: z.enum(MeetingStatus, 'Choose a meeting status.').optional(),
  q: text(200).default(''),
  mine: z
    .enum(['true', 'false'], 'Use true or false.')
    .default('false')
    .transform((value) => value === 'true'),
  page: wholeNumber('Use a page number from 1.').default(1),
  pageSize: wholeNumber('Use a page size from 1 to 50.')
    .refine((size) => size <= 50, 'Use a page size from 1 to 50.')
    .default(10),
});

export type ListMeetingsQuery = z.infer<typeof listMeetingsSchema>;

const DAY = 24 * 60 * 60 * 1000;

// A time in the wrong format reaches the checks below as plain text, so they only run when both times are valid.
const bothValid = { when: ({ issues }: { issues: unknown[] }) => issues.length === 0 };

/** 45 days cover the 6 weeks that a month view shows at most. */
export const calendarSchema = z
  .object({ from: dateTimeField, to: dateTimeField })
  .refine(({ from, to }) => to > from, { ...bothValid, path: ['to'], message: 'The end must be after the start.' })
  .refine(({ from, to }) => to.getTime() - from.getTime() <= 45 * DAY, {
    ...bothValid,
    path: ['to'],
    message: 'Use a period of at most 45 days.',
  });

export type CalendarQuery = z.infer<typeof calendarSchema>;

export const feedbackSchema = z.strictObject({
  rating: z.int('Choose a rating from 1 to 5.').min(1, 'Choose a rating from 1 to 5.').max(5, 'Choose a rating from 1 to 5.'),
  comment: requiredText(5000, 'Enter a comment.'),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
