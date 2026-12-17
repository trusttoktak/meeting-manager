import { randomUUID } from 'node:crypto';
import type { MeetingType, Outcome, Position, Prisma } from './generated/prisma/client.js';
import { POSITION_LABELS } from './modules/candidates/service.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

type Author = 'dan' | 'mia' | 'ploy' | 'recruiter';

interface SampleMeeting {
  /** Days from today. Never 0, so that a meeting is always clearly in the past or in the future. */
  day: number;
  /** Start in UTC. 2–9 is 9:00–16:00 in Bangkok. No two meetings share a day and an hour, so nothing overlaps. */
  hour: number;
  /** Empty for the generated title */
  title?: string;
  notes?: string;
  type: MeetingType;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
  interviewers: Author[];
  /** Only for meetings in the past that were not cancelled (R4, R6), and only from their interviewers (R9) */
  feedback?: { author: Author; rating: number; comment: string }[];
}

interface SampleCandidate {
  name: string;
  position: Position;
  /** Closed candidates must not have upcoming meetings (R13). */
  outcome?: Outcome;
  notes?: { author: Author; body: string; daysAgo: number }[];
  meetings: SampleMeeting[];
}

const CANDIDATES: SampleCandidate[] = [
  {
    name: 'Alice',
    position: 'SOFTWARE_ENGINEER',
    notes: [
      { author: 'mia', body: 'Asked about mentoring. Would like to meet the whole team.', daysAgo: 5 },
      { author: 'dan', body: 'Strong TypeScript. Go deeper on databases in the next round.', daysAgo: 11 },
    ],
    meetings: [
      {
        day: -12,
        hour: 3,
        title: 'Round 1 – Technical screen',
        type: 'ZOOM',
        status: 'CONFIRMED',
        interviewers: ['recruiter', 'dan'],
        feedback: [{ author: 'dan', rating: 4, comment: 'Clear answers and clean code. A little unsure about indexes.' }],
      },
      {
        day: -6,
        hour: 3,
        title: 'Round 2 – System design',
        notes: 'Whiteboard session about a booking system.',
        type: 'ONSITE',
        status: 'CONFIRMED',
        interviewers: ['dan', 'mia'],
        feedback: [
          { author: 'dan', rating: 4, comment: 'Good trade-offs and handled concurrency well.' },
          { author: 'mia', rating: 5, comment: 'Explains difficult things simply. Great fit for the team.' },
        ],
      },
      {
        day: 2,
        hour: 3,
        title: 'Round 3 – Meet the team',
        notes: 'Lunch with the team afterwards.',
        type: 'ONSITE',
        status: 'CONFIRMED',
        interviewers: ['mia', 'ploy'],
      },
    ],
  },
  {
    name: 'Bob',
    position: 'BACKEND_ENGINEER',
    notes: [{ author: 'recruiter', body: 'Can start in two months.', daysAgo: 7 }],
    meetings: [
      {
        day: -8,
        hour: 6,
        title: 'Round 1 – Technical screen',
        type: 'GOOGLE_MEET',
        status: 'CONFIRMED',
        interviewers: ['recruiter', 'dan'],
        feedback: [{ author: 'dan', rating: 3, comment: 'Solid basics, but needed hints on the second task.' }],
      },
      {
        day: 1,
        hour: 4,
        title: 'Round 2 – API design',
        type: 'GOOGLE_MEET',
        status: 'CONFIRMED',
        interviewers: ['dan', 'ploy'],
      },
      { day: 11, hour: 7, title: 'Round 3 – Manager interview', type: 'ONSITE', status: 'PENDING', interviewers: ['mia'] },
    ],
  },
  {
    name: 'Carol',
    position: 'FRONTEND_ENGINEER',
    outcome: 'PASSED',
    notes: [{ author: 'mia', body: 'Offer accepted.', daysAgo: 9 }],
    meetings: [
      {
        day: -20,
        hour: 2,
        title: 'Round 1 – Technical screen',
        type: 'ZOOM',
        status: 'CONFIRMED',
        interviewers: ['ploy'],
        feedback: [{ author: 'ploy', rating: 5, comment: 'Excellent knowledge of accessibility and CSS.' }],
      },
      {
        day: -14,
        hour: 8,
        title: 'Round 2 – Manager interview',
        type: 'ONSITE',
        status: 'CONFIRMED',
        interviewers: ['mia'],
        feedback: [{ author: 'mia', rating: 5, comment: 'Motivated and well prepared. Hire.' }],
      },
    ],
  },
  {
    name: 'David',
    position: 'QA_ENGINEER',
    outcome: 'REJECTED',
    meetings: [
      {
        day: -10,
        hour: 5,
        type: 'ZOOM',
        status: 'CONFIRMED',
        interviewers: ['ploy'],
        feedback: [{ author: 'ploy', rating: 2, comment: 'Little experience with test automation.' }],
      },
    ],
  },
  {
    name: 'Emma',
    position: 'FULLSTACK_ENGINEER',
    meetings: [
      { day: -4, hour: 7, title: 'Round 1 – Technical screen', type: 'ZOOM', status: 'CONFIRMED', interviewers: ['dan'] },
      { day: 5, hour: 2, title: 'Round 2 – System design', type: 'ONSITE', status: 'PENDING', interviewers: ['mia'] },
      { day: 31, hour: 4, title: 'Round 3 – Meet the team', type: 'ONSITE', status: 'PENDING', interviewers: ['ploy'] },
    ],
  },
  {
    name: 'Frank',
    position: 'DEVOPS_ENGINEER',
    meetings: [
      {
        day: 1,
        hour: 8,
        title: 'Round 1 – Technical screen',
        type: 'ZOOM',
        status: 'PENDING',
        interviewers: ['recruiter', 'mia'],
      },
      {
        day: 3,
        hour: 6,
        title: 'Round 2 – Incident exercise',
        notes: 'Moved because the meeting room is closed.',
        type: 'ONSITE',
        status: 'CANCELLED',
        interviewers: ['dan'],
      },
      { day: 9, hour: 6, title: 'Round 2 – Incident exercise', type: 'ZOOM', status: 'CONFIRMED', interviewers: ['dan'] },
    ],
  },
  {
    name: 'Grace',
    position: 'SOFTWARE_ENGINEER',
    meetings: [
      { day: -2, hour: 4, type: 'GOOGLE_MEET', status: 'CANCELLED', interviewers: ['ploy'] },
      {
        day: 4,
        hour: 4,
        notes: 'The candidate joins from abroad, so please be on time.',
        type: 'GOOGLE_MEET',
        status: 'CONFIRMED',
        interviewers: ['ploy', 'dan'],
      },
      { day: 12, hour: 3, title: 'Round 2 – Manager interview', type: 'ZOOM', status: 'PENDING', interviewers: ['mia'] },
    ],
  },
  {
    name: 'Henry',
    position: 'BACKEND_ENGINEER',
    meetings: [
      { day: -1, hour: 5, title: 'Round 1 – Technical screen', type: 'ZOOM', status: 'CONFIRMED', interviewers: ['dan', 'mia'] },
      { day: 3, hour: 9, title: 'Round 2 – API design', type: 'GOOGLE_MEET', status: 'CONFIRMED', interviewers: ['dan'] },
      { day: 17, hour: 5, title: 'Round 3 – Manager interview', type: 'ONSITE', status: 'PENDING', interviewers: ['mia'] },
    ],
  },
  {
    name: 'Iris',
    position: 'FRONTEND_ENGINEER',
    meetings: [
      { day: 6, hour: 7, type: 'ZOOM', status: 'CONFIRMED', interviewers: ['recruiter', 'ploy'] },
      { day: 24, hour: 3, title: 'Round 2 – Manager interview', type: 'ONSITE', status: 'PENDING', interviewers: ['mia'] },
    ],
  },
  {
    name: 'Jack',
    position: 'QA_ENGINEER',
    meetings: [
      { day: 8, hour: 2, type: 'GOOGLE_MEET', status: 'PENDING', interviewers: ['dan', 'mia', 'ploy'] },
      { day: 40, hour: 6, title: 'Round 2 – Meet the team', type: 'ONSITE', status: 'PENDING', interviewers: [] },
    ],
  },
];

interface SampleRows {
  candidates: Prisma.CandidateCreateManyInput[];
  meetings: Prisma.MeetingCreateManyInput[];
  interviewers: Prisma.MeetingInterviewerCreateManyInput[];
  feedback: Prisma.FeedbackCreateManyInput[];
  activities: Prisma.MeetingActivityCreateManyInput[];
  notes: Prisma.CandidateNoteCreateManyInput[];
}

/** Rows for every table, with dates around `now`. `userIds` are the ids of the demo accounts. */
export function buildSampleData(now: Date, userIds: Record<Author, string>): SampleRows {
  const rows: SampleRows = { candidates: [], meetings: [], interviewers: [], feedback: [], activities: [], notes: [] };
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  for (const { name, position, outcome, notes = [], meetings } of CANDIDATES) {
    const candidateId = randomUUID();
    rows.candidates.push({ id: candidateId, name, email: `${name.toLowerCase()}@example.com`, position, outcome });
    for (const { author, body, daysAgo } of notes) {
      const writtenAt = new Date(now.getTime() - daysAgo * DAY);
      rows.notes.push({ candidateId, authorId: userIds[author], body, createdAt: writtenAt, updatedAt: writtenAt });
    }

    for (const { day, hour, title, notes: description, type, status, interviewers, feedback = [] } of meetings) {
      const meetingId = randomUUID();
      const startAt = new Date(today + day * DAY + hour * HOUR);
      const endAt = new Date(startAt.getTime() + HOUR);
      // Booked three days before, as pending, and confirmed or cancelled one day later.
      const createdAt = new Date(Math.min(startAt.getTime(), now.getTime()) - 3 * DAY);
      const changedAt = new Date(createdAt.getTime() + DAY);
      rows.meetings.push({
        id: meetingId,
        candidateId,
        createdById: userIds.recruiter,
        title: title ?? `${name} – ${POSITION_LABELS[position]}`,
        description,
        startAt,
        endAt,
        status,
        type,
        createdAt,
        updatedAt: status === 'PENDING' ? createdAt : changedAt,
      });

      const activity = { meetingId, actorId: userIds.recruiter };
      rows.activities.push({ ...activity, action: 'CREATED', createdAt });
      if (status === 'CONFIRMED') {
        const changes = [{ field: 'status', from: 'PENDING', to: 'CONFIRMED' }];
        rows.activities.push({ ...activity, action: 'UPDATED', changes, createdAt: changedAt });
      }
      if (status === 'CANCELLED') rows.activities.push({ ...activity, action: 'CANCELLED', createdAt: changedAt });

      for (const person of interviewers) {
        rows.interviewers.push({ meetingId, userId: userIds[person], startAt, endAt, status });
      }
      for (const { author, rating, comment } of feedback) {
        const writtenAt = new Date(endAt.getTime() + HOUR / 2);
        rows.feedback.push({ meetingId, authorId: userIds[author], rating, comment, createdAt: writtenAt });
      }
    }
  }
  return rows;
}
