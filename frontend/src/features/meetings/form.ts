import dayjs, { type Dayjs } from 'dayjs';
import type { Meeting, MeetingCreateInput, MeetingUpdateInput } from '../../api/types';
import { atTime } from '../../lib/dates';
import type { MeetingFormValues, Period, WhenErrors } from './types';

/** Between the fields of the booking form and the bodies of the API. */

export const blankValues: MeetingFormValues = {
  name: '',
  email: '',
  position: undefined,
  title: '',
  date: null,
  start: null,
  end: null,
  type: undefined,
  status: 'PENDING',
  interviewerIds: [],
  notes: '',
};

export function valuesOf({ candidate, title, startAt, endAt, type, status, interviewers, description }: Meeting): MeetingFormValues {
  return {
    name: candidate.name,
    email: candidate.email,
    position: candidate.position,
    title,
    date: dayjs(startAt),
    start: dayjs(startAt),
    end: dayjs(endAt),
    type,
    // A cancelled meeting never gets as far as the form.
    status: status === 'CONFIRMED' ? 'CONFIRMED' : 'PENDING',
    interviewerIds: interviewers.map(({ id }) => id),
    notes: description ?? '',
  };
}

const startKey = ({ date, start }: MeetingFormValues) => [date?.format('YYYY-MM-DD'), start?.format('HH:mm')].join();
const timeKey = (values: MeetingFormValues) => [startKey(values), values.end?.format('HH:mm')].join();
const peopleKey = ({ interviewerIds }: MeetingFormValues) => interviewerIds.toSorted().join();

export const sameStart = (a: MeetingFormValues, b: MeetingFormValues) => startKey(a) === startKey(b);
export const sameTimes = (a: MeetingFormValues, b: MeetingFormValues) => timeKey(a) === timeKey(b);

/** Whether anything about the meeting itself changed, leaving out who the candidate is */
export function hasMeetingChanges(values: MeetingFormValues, initial: MeetingFormValues) {
  const key = (from: MeetingFormValues) => {
    const { title, type, status, notes } = from;
    return JSON.stringify([title.trim(), timeKey(from), type, status, peopleKey(from), notes.trim()]);
  };
  return key(values) !== key(initial);
}

export function hasChanges(values: MeetingFormValues, initial: MeetingFormValues) {
  const key = ({ name, email, position }: MeetingFormValues) => JSON.stringify([name.trim(), email.trim(), position]);
  return key(values) !== key(initial) || hasMeetingChanges(values, initial);
}

/** The form has one day, so a meeting starts and ends on it. */
export function toPeriod({ date, start, end }: MeetingFormValues): Period | null {
  return date && start && end ? { startAt: atTime(date, start), endAt: atTime(date, end) } : null;
}

/** What is wrong with the day and the times (R1, R2). The stored ones may stay, also when they are over. */
export function whenErrors(values: MeetingFormValues, stored?: MeetingFormValues): WhenErrors {
  const { date, start, end } = values;
  const errors: WhenErrors = {};
  const isOver = (time: Dayjs) => (date ? Date.parse(atTime(date, time)) <= Date.now() : false);

  const isStoredDay = stored?.date && date?.isSame(stored.date, 'day');
  if (!isStoredDay && date?.isBefore(dayjs(), 'day')) errors.date = 'Date must be today or later.';

  if (start && !(stored && sameStart(values, stored)) && isOver(start)) errors.start = 'Start time must be in the future.';

  if (end && !(stored && sameTimes(values, stored))) {
    // The order is known before there is a day.
    const day = date ?? dayjs();
    if (start && atTime(day, end) <= atTime(day, start)) errors.end = 'End time must be after start time.';
    else if (isOver(end)) errors.end = 'End time must be in the future.';
  }
  return errors;
}

/** Only for values that passed the checks of the form. */
export function toCreateInput(values: MeetingFormValues, candidateId?: string): MeetingCreateInput {
  const { name, email, position, title, type, status, interviewerIds, notes } = values;
  const period = toPeriod(values);
  if (!period || !type || !position) throw new Error('The form is not complete');
  const fields = { title: title.trim(), description: notes.trim(), ...period, status, type, interviewerIds };
  return candidateId ? { ...fields, candidateId } : { ...fields, candidate: { name: name.trim(), email: email.trim(), position } };
}

/** Only what the user changed (SPEC 4.3) */
export function toUpdateInput(values: MeetingFormValues, meeting: Meeting): MeetingUpdateInput {
  const initial = valuesOf(meeting);
  const input: MeetingUpdateInput = {};
  if (values.title.trim() !== initial.title.trim()) input.title = values.title.trim();
  if (values.notes.trim() !== initial.notes.trim()) input.description = values.notes.trim();
  if (values.status !== initial.status) input.status = values.status;
  if (values.type !== initial.type) input.type = values.type;
  if (peopleKey(values) !== peopleKey(initial)) input.interviewerIds = values.interviewerIds;
  const period = sameTimes(values, initial) ? null : toPeriod(values);
  if (period && !sameStart(values, initial)) input.startAt = period.startAt;
  // The form has no seconds, but a meeting made through the API may.
  if (period && period.endAt !== dayjs(meeting.endAt).startOf('minute').toISOString()) input.endAt = period.endAt;
  return input;
}
