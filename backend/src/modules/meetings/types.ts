import type { ActivityAction, MeetingStatus, MeetingType } from '../../generated/prisma/client.js';
import type { CandidateSummary } from '../candidates/types.js';

export interface MeetingResponse {
  id: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  status: MeetingStatus;
  type: MeetingType;
  candidate: CandidateSummary;
  interviewers: { id: string; name: string; email: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface MeetingListResponse {
  data: MeetingResponse[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface FeedbackResponse {
  id: string;
  rating: number;
  comment: string;
  author: { id: string; name: string };
  createdAt: string;
}

/** One entry of an activity. The text of the notes is never stored, so `description` has only `null`. */
export interface ActivityChange {
  field: 'title' | 'description' | 'startAt' | 'endAt' | 'status' | 'type' | 'interviewers';
  from: string | string[] | null;
  to: string | string[] | null;
}

export interface ActivityResponse {
  id: string;
  action: ActivityAction;
  createdAt: string;
  actor: { id: string; name: string };
  /** Empty unless the action is `UPDATED` */
  changes: ActivityChange[];
}

/** The people and the time that a create or an update tries to reserve */
export interface Booking {
  /** Missing while the meeting does not exist yet */
  meetingId?: string;
  candidateId: string;
  interviewerIds: string[];
  startAt: Date;
  endAt: Date;
}
