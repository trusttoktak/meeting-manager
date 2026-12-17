import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import type { Meeting } from '../../../src/api/types';
import { blankValues, hasChanges, toCreateInput, toPeriod, toUpdateInput, valuesOf } from '../../../src/features/meetings/form';
import type { MeetingFormValues } from '../../../src/features/meetings/types';

const person = (id: string) => ({ id, name: id, email: `${id}@example.com` });
const meeting: Meeting = {
  id: 'meeting-1',
  title: 'Round 1',
  description: 'Bring a laptop',
  startAt: '2026-12-18T03:00:00.000Z',
  endAt: '2026-12-18T04:00:00.000Z',
  status: 'PENDING',
  type: 'ZOOM',
  candidate: { id: 'alice', name: 'Alice', email: 'alice@example.com', position: 'SOFTWARE_ENGINEER', outcome: 'IN_PROGRESS' },
  interviewers: [person('dan'), person('mia')],
  createdAt: '2026-12-16T02:00:00.000Z',
  updatedAt: '2026-12-16T02:00:00.000Z',
};
const stored = valuesOf(meeting);
const time = (text: string) => dayjs(`2026-01-01T${text}`);
const change = (changes: Partial<MeetingFormValues>) => toUpdateInput({ ...stored, ...changes }, meeting);

// The tests run in Asia/Bangkok (UTC+7).
describe('what the booking form sends (SPEC 4.3, 8)', () => {
  const booking: MeetingFormValues = {
    ...blankValues,
    name: ' Nina ',
    email: ' nina@example.com ',
    position: 'QA_ENGINEER',
    title: ' ',
    date: dayjs('2026-12-18'),
    start: time('10:00'),
    end: time('11:30'),
    type: 'ONSITE',
    interviewerIds: ['dan'],
    notes: ' Room 4 ',
  };

  it('turns the day and the times of the browser into UTC', () => {
    expect(toPeriod(booking)).toEqual({ startAt: '2026-12-18T03:00:00.000Z', endAt: '2026-12-18T04:30:00.000Z' });
    expect(toPeriod({ ...booking, start: null })).toBeNull();
  });

  it('sends a new candidate', () => {
    expect(toCreateInput(booking)).toEqual({
      candidate: { name: 'Nina', email: 'nina@example.com', position: 'QA_ENGINEER' },
      title: '',
      description: 'Room 4',
      startAt: '2026-12-18T03:00:00.000Z',
      endAt: '2026-12-18T04:30:00.000Z',
      status: 'PENDING',
      type: 'ONSITE',
      interviewerIds: ['dan'],
    });
  });

  it('sends only the id of an existing candidate', () => {
    const input = toCreateInput(booking, 'alice');
    expect(input).toMatchObject({ candidateId: 'alice' });
    expect(input).not.toHaveProperty('candidate');
  });
});

describe('what the edit form sends: only what changed (SPEC 4.3)', () => {
  it.each<[string, Partial<MeetingFormValues>, object]>([
    ['title', { title: 'Round 2' }, { title: 'Round 2' }],
    ['an emptied title', { title: '' }, { title: '' }],
    ['emptied notes', { notes: '' }, { description: '' }],
    ['status', { status: 'CONFIRMED' }, { status: 'CONFIRMED' }],
    ['type', { type: 'ONSITE' }, { type: 'ONSITE' }],
    ['interviewers', { interviewerIds: ['dan'] }, { interviewerIds: ['dan'] }],
    ['end', { end: time('12:00') }, { endAt: '2026-12-18T05:00:00.000Z' }],
    ['day', { date: dayjs('2026-12-19') }, { startAt: '2026-12-19T03:00:00.000Z', endAt: '2026-12-19T04:00:00.000Z' }],
  ])('%s', (_, changes, input) => {
    expect(change(changes)).toEqual(input);
    expect(hasChanges({ ...stored, ...changes }, stored)).toBe(true);
  });

  it.each<[string, Partial<MeetingFormValues>]>([
    ['nothing', {}],
    ['spaces around a text', { title: ' Round 1 ', notes: 'Bring a laptop\n' }],
    ['the order of the interviewers', { interviewerIds: ['mia', 'dan'] }],
    ['the same time picked again', { date: dayjs('2026-12-18'), start: time('10:00') }],
  ])('does not count %s as a change', (_, changes) => {
    expect(change(changes)).toEqual({});
    expect(hasChanges({ ...stored, ...changes }, stored)).toBe(false);
  });

  it('counts an emptied time as a change', () => {
    expect(hasChanges({ ...stored, start: null }, stored)).toBe(true);
  });

  describe('of a meeting that crosses midnight here', () => {
    const late = { ...meeting, startAt: '2026-12-18T16:30:00.000Z', endAt: '2026-12-18T17:30:00.000Z' };

    it('leaves the times alone when something else changes', () => {
      expect(toUpdateInput({ ...valuesOf(late), title: 'Late' }, late)).toEqual({ title: 'Late' });
    });

    it('leaves the seconds alone that only the API can give a meeting', () => {
      const odd: Meeting = { ...meeting, startAt: '2026-12-18T03:00:30.000Z', endAt: '2026-12-18T04:00:30.000Z' };
      expect(toUpdateInput({ ...valuesOf(odd), end: time('12:00') }, odd)).toEqual({ endAt: '2026-12-18T05:00:00.000Z' });
      expect(toUpdateInput({ ...valuesOf(odd), start: time('09:00') }, odd)).toEqual({ startAt: '2026-12-18T02:00:00.000Z' });
    });

    it('ends on the day it starts once a time changes', () => {
      expect(toUpdateInput({ ...valuesOf(late), start: time('21:00'), end: time('22:00') }, late)).toEqual({
        startAt: '2026-12-18T14:00:00.000Z',
        endAt: '2026-12-18T15:00:00.000Z',
      });
      // Only the start is changed, but the end moves to the same day.
      expect(toUpdateInput({ ...valuesOf(late), start: time('00:10') }, late)).toEqual({
        startAt: '2026-12-17T17:10:00.000Z',
        endAt: '2026-12-17T17:30:00.000Z',
      });
    });
  });
});
