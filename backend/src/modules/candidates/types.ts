import type { Outcome, Position } from '../../generated/prisma/client.js';
import type { FeedbackResponse, MeetingResponse } from '../meetings/types.js';

export interface CandidateSummary {
  id: string;
  name: string;
  email: string;
  position: Position;
  outcome: Outcome;
}

export interface CandidateNoteResponse {
  author: { id: string; name: string };
  body: string;
  updatedAt: string;
}

export interface MeetingWithFeedbackResponse extends MeetingResponse {
  feedback: FeedbackResponse[];
}

export interface CandidateDetailResponse extends CandidateSummary {
  notes: CandidateNoteResponse[];
  upcomingMeetings: MeetingWithFeedbackResponse[];
  history: MeetingWithFeedbackResponse[];
}
