import { describe, expect, it } from 'vitest';
import type { Activity } from '../../../src/api/types';
import { describeActivity } from '../../../src/features/meetings/activity';

const entry = (action: Activity['action'], changes: Activity['changes'] = []): Activity => ({
  id: 'a',
  action,
  createdAt: '2026-12-15T02:00:00.000Z',
  actor: { id: 'r', name: 'Demo Recruiter' },
  changes,
});
const updated = (...changes: Activity['changes']) => describeActivity(entry('UPDATED', changes));
const day17 = '2026-12-17T03:00:00.000Z';
const day18 = '2026-12-18T03:00:00.000Z';

// The tests run in Asia/Bangkok (UTC+7).
describe('what the activity of a meeting says (SPEC 4.4)', () => {
  it('says who created or cancelled it', () => {
    expect(describeActivity(entry('CREATED'))).toEqual(['Demo Recruiter created the meeting']);
    expect(describeActivity(entry('CANCELLED'))).toEqual(['Demo Recruiter cancelled the meeting']);
  });

  it('says that the notes were updated, without null', () => {
    expect(updated({ field: 'description', from: null, to: null })).toEqual(['Demo Recruiter updated the meeting notes']);
  });

  it('mentions a moved meeting once, as in the design', () => {
    expect(
      updated({ field: 'startAt', from: day17, to: day18 }, { field: 'endAt', from: '2026-12-17T04:00:00.000Z', to: '2026-12-18T04:00:00.000Z' }),
    ).toEqual(['Demo Recruiter changed the time: Dec 17, 10:00 AM → Dec 18, 10:00 AM']);
  });

  it('mentions the end when the meeting became longer or shorter', () => {
    const end = { field: 'endAt', from: '2026-12-17T04:00:00.000Z', to: '2026-12-18T05:30:00.000Z' } as const;
    expect(updated({ field: 'startAt', from: day17, to: day18 }, end)).toEqual([
      'Demo Recruiter changed the time: Dec 17, 10:00 AM → Dec 18, 10:00 AM',
      'Demo Recruiter changed the end time: Dec 17, 11:00 AM → Dec 18, 12:30 PM',
    ]);
    expect(updated(end)).toEqual(['Demo Recruiter changed the end time: Dec 17, 11:00 AM → Dec 18, 12:30 PM']);
  });

  it('uses the words of the screens for a status and a type', () => {
    expect(updated({ field: 'status', from: 'PENDING', to: 'CONFIRMED' }, { field: 'type', from: 'GOOGLE_MEET', to: 'ONSITE' })).toEqual([
      'Demo Recruiter changed the status: Pending → Confirmed',
      'Demo Recruiter changed the meeting type: Google Meet → Onsite',
    ]);
  });

  it('names the title and the interviewers, also when there were none', () => {
    expect(updated({ field: 'title', from: 'Round 1', to: 'Round 2' }, { field: 'interviewers', from: [], to: ['Dan', 'Mia'] })).toEqual([
      'Demo Recruiter changed the title: Round 1 → Round 2',
      'Demo Recruiter changed the interviewers: none → Dan, Mia',
    ]);
  });
});
