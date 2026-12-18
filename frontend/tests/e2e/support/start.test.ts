import { describe, expect, it } from 'vitest';
import { DAY_WAIT, planMeeting, START_GRACE, START_WAIT, startSoon } from '../../../e2e/support/start';

/** Every tenth of a second of one minute, as the moment of booking */
const moments = Array.from({ length: 600 }, (_, i) => Date.UTC(2026, 11, 18, 3, 33, 0, i * 100));

describe('startSoon', () => {
  it('R2: starts on a whole minute, at least 90 seconds after booking, for the steps that come before the start', () => {
    for (const now of moments) {
      const { startAt } = startSoon(now);
      expect(startAt.getTime() % 60_000).toBe(0);
      expect(startAt.getTime() - now).toBeGreaterThanOrEqual(90_000);
    }
  });

  it('R6: waits until 30 seconds after the start, whenever in the minute the meeting is booked', () => {
    for (const now of moments) {
      const { startAt, waitUntil } = startSoon(now);
      expect(waitUntil.getTime() - startAt.getTime()).toBe(30_000);
    }
  });

  it('never waits more than 3 minutes from booking', () => {
    for (const now of moments) expect(startSoon(now).waitUntil.getTime() - now).toBeLessThanOrEqual(START_WAIT);
  });
});

/** Every 20 seconds of one day in UTC, which holds midnight in each timezone below */
const day = Array.from({ length: 4320 }, (_, i) => Date.UTC(2026, 11, 18, 0, 0, 20 * i));
const timezones = ['Asia/Bangkok', 'America/New_York'];
const dayIn = (timeZone: string, at: number | Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
const MINUTE = 60_000;

describe('planMeeting', () => {
  it('SPEC 4.3: starts and ends on the day it is booked, in the timezone of the browser, also just before midnight', () => {
    for (const timeZone of timezones)
      for (const now of day) {
        const plan = planMeeting(now, timeZone);
        if (!plan) continue;
        expect(dayIn(timeZone, plan.startAt)).toBe(dayIn(timeZone, now));
        expect(dayIn(timeZone, plan.endAt)).toBe(dayIn(timeZone, now));
      }
  });

  it('SPEC 4.3: at 11:40 PM in Bangkok, books 11:42 PM to 11:59 PM instead of a meeting that crosses midnight', () => {
    const plan = planMeeting(Date.UTC(2026, 11, 18, 16, 40), 'Asia/Bangkok');
    expect(plan?.startAt.toISOString()).toBe('2026-12-18T16:42:00.000Z');
    expect(plan?.endAt.toISOString()).toBe('2026-12-18T16:59:00.000Z');
  });

  it('lasts 30 minutes when the day has room for it', () => {
    const plan = planMeeting(Date.UTC(2026, 11, 18, 3, 33), 'Asia/Bangkok');
    expect(plan && plan.endAt.getTime() - plan.startAt.getTime()).toBe(30 * MINUTE);
  });

  it('has not ended while the test waits for Add Feedback and gives it, a few minutes after the start', () => {
    for (const timeZone of timezones)
      for (const now of day) {
        const plan = planMeeting(now, timeZone);
        if (plan) expect(plan.endAt.getTime() - plan.waitUntil.getTime()).toBeGreaterThanOrEqual(4 * MINUTE);
      }
  });

  it('R2, R6: starts and waits for Add Feedback as startSoon says, whenever there is room', () => {
    for (const now of day) {
      const plan = planMeeting(now, 'Asia/Bangkok');
      if (plan) expect({ startAt: plan.startAt, waitUntil: plan.waitUntil }).toEqual(startSoon(now));
    }
    expect(START_GRACE).toBe(30_000);
  });

  it('just before midnight, has room again within DAY_WAIT, which the test waits for the next day at most', () => {
    for (const timeZone of timezones)
      for (const [i, now] of day.entries()) {
        if (planMeeting(now, timeZone)) continue;
        const next = day.slice(i).find((later) => planMeeting(later, timeZone));
        expect(next).toBeDefined();
        expect((next ?? Infinity) - now).toBeLessThanOrEqual(DAY_WAIT);
      }
  });
});
