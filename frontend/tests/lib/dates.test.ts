import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatPeriod, formatPeriodWithOffset, timezoneNote } from '../../src/lib/dates';

afterEach(() => { vi.unstubAllEnvs(); });

// The tests run in Asia/Bangkok (UTC+7).
describe('dates (SPEC 4.2)', () => {
  it('shows a period in the timezone of the browser', () => {
    expect(formatPeriod('2026-12-18T03:00:00.000Z', '2026-12-18T04:30:00.000Z')).toBe('Dec 18, 2026 · 10:00 AM – 11:30 AM');
  });

  it('names both days when the meeting crosses midnight for the person who looks at it (SPEC 4.3)', () => {
    expect(formatPeriod('2026-12-31T16:30:00.000Z', '2026-12-31T17:30:00.000Z')).toBe(
      'Dec 31, 2026 · 11:30 PM – Jan 1, 2027 · 12:30 AM',
    );
  });

  it.each([
    ['Asia/Bangkok', '2026-12-18T03:00:00.000Z', 'Dec 18, 2026 · 10:00 AM – 11:00 AM (GMT+7)'],
    // Winter now, summer on the day of the meeting
    ['America/New_York', '2027-07-18T15:00:00.000Z', 'Jul 18, 2027 · 11:00 AM – 12:00 PM (GMT-4)'],
  ])('adds the offset that %s has on the day of the meeting (SPEC 5)', (zone, startAt, text) => {
    vi.stubEnv('TZ', zone);
    expect(formatPeriodWithOffset(startAt, new Date(Date.parse(startAt) + 3_600_000).toISOString())).toBe(text);
  });

  it('names the timezone of the browser and its offset (SPEC 5)', () => {
    expect(timezoneNote()).toBe('Times shown in Asia/Bangkok (GMT+7)');
  });

  it.each([
    ['Australia/Adelaide', '2026-12-16', 'GMT+10:30'],
    ['America/New_York', '2026-12-16', 'GMT-5'],
    ['America/New_York', '2026-07-16', 'GMT-4'],
  ])('uses the offset that %s has on %s', (zone, today, offset) => {
    vi.stubEnv('TZ', zone);
    vi.setSystemTime(`${today}T12:00:00Z`);
    expect(timezoneNote()).toBe(`Times shown in ${zone} (${offset})`);
  });
});
