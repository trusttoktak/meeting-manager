import type { components } from './schema';

type Schemas = components['schemas'];

export type Activity = Schemas['Activity'];
export type Candidate = Schemas['Candidate'];
export type CandidateDetail = Schemas['CandidateDetail'];
export type CandidateUpdateInput = Schemas['CandidateUpdateInput'];
export type ErrorBody = Schemas['ErrorResponse']['error'];
export type ErrorCode = Schemas['ErrorCode'];
export type Feedback = Schemas['Feedback'];
export type FeedbackInput = Schemas['FeedbackInput'];
export type Interviewer = Schemas['Interviewer'];
export type LoginInput = Schemas['LoginInput'];
export type Meeting = Schemas['Meeting'];
export type MeetingWithFeedback = Schemas['MeetingWithFeedback'];
export type MeetingCreateInput = Schemas['MeetingCreateInput'];
export type MeetingUpdateInput = Schemas['MeetingUpdateInput'];
export type Permission = Schemas['Permission'];
export type Position = Schemas['Position'];
export type RegisterInput = Schemas['RegisterInput'];
export type Role = Schemas['Role'];
export type Session = Schemas['Session'];
export type User = Schemas['User'];
export type UserUpdateInput = Schemas['UserUpdateInput'];
