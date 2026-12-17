import type { Activity, Candidate, ErrorBody, Feedback, Meeting, Permission, User } from '../api/types';
import type { ids } from './db';

export interface MeetingRow extends Omit<Meeting, 'candidate' | 'interviewers'> {
  candidateId: string;
  interviewerIds: string[];
  feedback: Feedback[];
  activity: Activity[];
}

export interface NoteRow {
  candidateId: string;
  authorId: string;
  body: string;
  updatedAt: string;
}

export interface Db {
  users: User[];
  candidates: Candidate[];
  meetings: MeetingRow[];
  notes: NoteRow[];
  passwords: Map<string, string>;
  sessionUserId: string | null;
}

type SampleUser = keyof typeof ids;

export interface MeetingSeed {
  who: string;
  /** Days from today, so that Upcoming and History always have content. */
  day: number;
  hour: number;
  status?: Meeting['status'];
  type?: Meeting['type'];
  by?: (SampleUser)[];
  title?: string;
  notes?: string;
  feedback?: [by: SampleUser, rating: number, comment: string];
}

export type Details = NonNullable<ErrorBody['details']>;

export interface Context {
  query: URLSearchParams;
  id: string;
  user: User;
  can: (permission: Permission) => boolean;
  /** The app only sends bodies that are typed from the contract, so they are trusted here. */
  body: <T>() => Promise<T>;
}
