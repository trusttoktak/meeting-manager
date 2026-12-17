import type { Dayjs } from 'dayjs';
import type { FeedbackInput, Meeting, MeetingCreateInput, MeetingUpdateInput, Position } from '../../api/types';

export type MeetingView = 'upcoming' | 'history';

/** What the dashboard shows. The address of the page is the only place that holds it. */
export interface MeetingFilters {
  view: MeetingView;
  q: string;
  /** Unset for every status */
  status: Meeting['status'] | undefined;
  /** Only meetings where the user is an interviewer */
  mine: boolean;
  page: number;
}

/** What the booking form holds. The day and the times are in the timezone of the browser. */
export interface MeetingFormValues {
  name: string;
  email: string;
  position: Position | undefined;
  title: string;
  date: Dayjs | null;
  start: Dayjs | null;
  end: Dayjs | null;
  type: Meeting['type'] | undefined;
  /** CANCELLED is not here: that has its own button */
  status: EditableStatus;
  interviewerIds: string[];
  notes: string;
}

/** What the feedback form holds. There is no rating until one is chosen. */
export type FeedbackValues = Partial<FeedbackInput> & Pick<FeedbackInput, 'comment'>;

/** What is wrong with the day and the times, by field */
export type WhenErrors = Partial<Record<'date' | 'start' | 'end', string>>;

export type EditableStatus = Exclude<Meeting['status'], 'CANCELLED'>;

/** As the API has it: both in UTC */
export type Period = Pick<Meeting, 'startAt' | 'endAt'>;

export type SaveInput = { create: MeetingCreateInput } | { id: string; changes: MeetingUpdateInput };
