import type { Activity, Candidate, Feedback, Position, Role, User } from '../api/types';
import type { Db, MeetingRow, MeetingSeed, NoteRow } from './types';

/** Same people as the sample data in SPEC 7. Everything lives in memory and starts over on refresh. */

// Local sample password, the same default as docker-compose.yml
export const MOCK_PASSWORD = 'Interview#2026';

let counter = 1000;
const fixedId = (group: number, n: number) => `00000000-0000-4000-8${group}00-${String(n).padStart(12, '0')}`;
export const newId = () => fixedId(9, ++counter);

export const ids = {
  recruiter: fixedId(1, 1),
  dan: fixedId(1, 2),
  mia: fixedId(1, 3),
  ploy: fixedId(1, 4),
  nok: fixedId(1, 5),
  alice: fixedId(2, 1),
};

const positionLabels: Record<Position, string> = {
  SOFTWARE_ENGINEER: 'Software Engineer',
  BACKEND_ENGINEER: 'Backend Engineer',
  FRONTEND_ENGINEER: 'Frontend Engineer',
  FULLSTACK_ENGINEER: 'Full Stack Engineer',
  QA_ENGINEER: 'QA Engineer',
  DEVOPS_ENGINEER: 'DevOps Engineer',
};

export const defaultTitle = (candidate: Pick<Candidate, 'name' | 'position'>) =>
  `${candidate.name} – ${positionLabels[candidate.position]}`;

const candidateSeeds: [name: string, position: Position, outcome?: Candidate['outcome']][] = [
  ['Alice', 'SOFTWARE_ENGINEER'],
  ['Bob', 'BACKEND_ENGINEER'],
  ['Chai', 'FRONTEND_ENGINEER'],
  ['Emma', 'FULLSTACK_ENGINEER'],
  ['Farid', 'QA_ENGINEER'],
  ['Grace', 'DEVOPS_ENGINEER'],
  ['Hiro', 'BACKEND_ENGINEER'],
  ['Ivy', 'SOFTWARE_ENGINEER', 'PASSED'],
  ['Jon', 'FRONTEND_ENGINEER', 'REJECTED'],
];

const meetingSeeds: MeetingSeed[] = [
  // Upcoming
  { who: 'Alice', day: 2, hour: 10, status: 'CONFIRMED', type: 'GOOGLE_MEET', by: ['dan', 'mia'], notes: 'Focus on system design.' },
  { who: 'Bob', day: 5, hour: 14, type: 'ONSITE', by: ['mia'] },
  { who: 'Chai', day: 6, hour: 9.5, type: 'ZOOM' },
  { who: 'Emma', day: 7, hour: 11, status: 'CONFIRMED', type: 'ONSITE', by: ['ploy'] },
  { who: 'Farid', day: 8, hour: 13, type: 'GOOGLE_MEET', by: ['dan'] },
  { who: 'Grace', day: 9, hour: 15, status: 'CONFIRMED', type: 'ZOOM', by: ['dan', 'ploy'] },
  { who: 'Bob', day: 12, hour: 10, type: 'GOOGLE_MEET', by: ['dan'], title: 'Round 2 – System design' },
  { who: 'Chai', day: 13, hour: 16, type: 'ONSITE', by: ['mia', 'ploy'], title: 'Round 2 – Portfolio review' },
  { who: 'Alice', day: 14, hour: 10, type: 'ONSITE', by: ['mia'], title: 'Final round – Meet the manager' },
  { who: 'Emma', day: 15, hour: 13.5, type: 'ZOOM', by: ['recruiter'] },
  { who: 'Farid', day: 16, hour: 9, status: 'CONFIRMED', type: 'GOOGLE_MEET', by: ['ploy'] },
  { who: 'Grace', day: 19, hour: 11, type: 'ONSITE' },
  // History
  { who: 'Hiro', day: -1, hour: 10, status: 'CONFIRMED', type: 'ZOOM', by: ['dan'] },
  { who: 'Alice', day: -2, hour: 14, status: 'CONFIRMED', type: 'ZOOM', by: ['dan'], title: 'Round 1 – Coding', feedback: ['dan', 4, 'Clear answers and tidy code.'] },
  { who: 'Bob', day: -3, hour: 11, status: 'CANCELLED', type: 'ONSITE', by: ['mia'] },
  { who: 'Grace', day: -4, hour: 9, status: 'CONFIRMED', type: 'GOOGLE_MEET', by: ['ploy'], title: 'Phone screen', feedback: ['ploy', 3, 'Good basics, limited cloud experience.'] },
  { who: 'Ivy', day: -5, hour: 15, status: 'CONFIRMED', type: 'ONSITE', by: ['mia'], title: 'Final round – Meet the manager', feedback: ['mia', 5, 'Strong hire.'] },
  { who: 'Emma', day: -6, hour: 10, status: 'CONFIRMED', type: 'ZOOM', by: ['recruiter'], title: 'Phone screen', feedback: ['recruiter', 4, 'Motivated and well prepared.'] },
  { who: 'Jon', day: -7, hour: 13, status: 'CONFIRMED', type: 'GOOGLE_MEET', by: ['ploy', 'dan'], feedback: ['ploy', 2, 'Struggled with state management.'] },
  { who: 'Ivy', day: -8, hour: 10, status: 'CONFIRMED', type: 'ZOOM', by: ['dan'], title: 'Round 1 – Coding', feedback: ['dan', 5, 'Excellent problem solving.'] },
  { who: 'Chai', day: -9, hour: 14, status: 'CANCELLED', type: 'ZOOM' },
  { who: 'Farid', day: -10, hour: 11, type: 'ONSITE', by: ['mia'], title: 'Phone screen' },
  { who: 'Jon', day: -12, hour: 9.5, status: 'CANCELLED', type: 'ONSITE', by: ['dan'] },
  { who: 'Hiro', day: -13, hour: 16, status: 'CONFIRMED', type: 'GOOGLE_MEET', by: ['recruiter'], title: 'Phone screen' },
];

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function createDb(): Db {
  const user = (id: string, name: string, role: Role, status: User['status'] = 'ACTIVE'): User => ({
    id,
    name,
    email: role === 'RECRUITER' ? 'recruiter@example.com' : `${name.toLowerCase()}@example.com`,
    role,
    status,
    createdAt: new Date(Date.now() - 30 * DAY).toISOString(),
  });
  const users = [
    user(ids.recruiter, 'Demo Recruiter', 'RECRUITER'),
    user(ids.dan, 'Dan', 'INTERVIEWER'),
    user(ids.mia, 'Mia', 'INTERVIEWER'),
    user(ids.ploy, 'Ploy', 'INTERVIEWER'),
    user(ids.nok, 'Nok', 'INTERVIEWER', 'PENDING'),
  ];
  const personRef = (id: string) => ({ id, name: users.find((person) => person.id === id)?.name ?? '' });

  const candidates = candidateSeeds.map(([name, position, outcome = 'IN_PROGRESS'], index): Candidate => ({
    id: fixedId(2, index + 1),
    name,
    email: `${name.toLowerCase()}@example.com`,
    position,
    outcome,
  }));

  const toRow = (seed: Omit<MeetingSeed, 'day' | 'hour'>, start: Date, index: number): MeetingRow => {
    const candidate = candidates.find((item) => item.name === seed.who);
    if (!candidate) throw new Error(`Unknown sample candidate ${seed.who}`);
    const endAt = new Date(start.getTime() + 60 * MINUTE).toISOString();
    const createdAt = new Date(Math.min(Date.now(), start.getTime()) - 3 * DAY).toISOString();
    const entry = { createdAt, actor: personRef(ids.recruiter), changes: [] };
    const activity: Activity[] = [{ id: newId(), action: 'CREATED', ...entry }];
    if (seed.status === 'CANCELLED') activity.unshift({ id: newId(), action: 'CANCELLED', ...entry });
    const feedback: Feedback[] = [];
    if (seed.feedback) {
      const [by, rating, comment] = seed.feedback;
      feedback.push({ id: newId(), rating, comment, createdAt: endAt, author: personRef(ids[by]) });
    }
    return {
      id: fixedId(3, index + 1),
      title: seed.title ?? defaultTitle(candidate),
      description: seed.notes ?? null,
      startAt: start.toISOString(),
      endAt,
      status: seed.status ?? 'PENDING',
      type: seed.type ?? 'ONSITE',
      createdAt,
      updatedAt: createdAt,
      candidateId: candidate.id,
      interviewerIds: (seed.by ?? []).map((key) => ids[key]),
      feedback,
      activity,
    };
  };

  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const meetings = meetingSeeds.map((seed, index) => {
    const start = new Date(midnight);
    start.setDate(start.getDate() + seed.day);
    start.setMinutes(seed.hour * 60);
    return toRow(seed, start, index);
  });
  // One interview is always going on, so feedback can be given from Upcoming too.
  const startedRecently = new Date((Math.floor(Date.now() / MINUTE) - 15) * MINUTE);
  meetings.push(
    toRow(
      { who: 'Hiro', status: 'CONFIRMED', type: 'GOOGLE_MEET', by: ['mia'], title: 'Round 2 – API design' },
      startedRecently,
      meetings.length,
    ),
  );

  const updatedAt = new Date(Date.now() - DAY).toISOString();
  const notes: NoteRow[] = [
    { candidateId: ids.alice, authorId: ids.dan, body: 'Strong in algorithms. Ask about scaling next time.', updatedAt },
    { candidateId: ids.alice, authorId: ids.recruiter, body: 'Available to start in February.', updatedAt },
  ];

  return {
    users,
    candidates,
    meetings,
    notes,
    passwords: new Map(users.map((person) => [person.email, MOCK_PASSWORD])),
    sessionUserId: null,
  };
}

export let db = createDb();

/** For tests: start from the sample data again. */
export function resetDb() {
  db = createDb();
}

/** For tests: skip the login request. */
export function signInAs(userId: string | null) {
  db.sessionUserId = userId;
}
