/** E2E-3 books a meeting that starts soon, as R2 lets nobody book one that has started, then waits for it to start (R6). */

/** At least this long from booking to the start, for the steps that show the meeting before it starts */
const LEAD = 90_000;
/** How long after the start Add Feedback may take to appear, with a reload every few seconds */
export const START_GRACE = 30_000;
/** The longest wait from booking, past which the test fails */
export const START_WAIT = 3 * 60_000;

/** The longest wait for the next day, past which the test fails */
export const DAY_WAIT = 8 * 60_000;
/** How long the meeting lasts when the day has room for it */
const LENGTH = 30 * 60_000;
/** The shortest meeting: it must not end before the test has waited for Add Feedback and given it */
const SHORTEST = 5 * 60_000;

/** When the meeting starts, on a whole minute, and until when the test waits for Add Feedback */
export function startSoon(now: number) {
  const startAt = new Date(Math.ceil((now + LEAD) / 60_000) * 60_000);
  return { startAt, waitUntil: new Date(startAt.getTime() + START_GRACE) };
}

/**
 * The meeting booked at `now`, as `startSoon` times it. It starts and ends on the day it is booked in the timezone of the
 * browser: a meeting has one day (SPEC 4.3), and My Calendar opens on today. Just before midnight it is cut short to end
 * at 11:59 PM. Null when that day has no room left for it: the test then waits for the next day.
 */
export function planMeeting(now: number, timeZone: string) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const today = day.format(new Date(now));
  const { startAt, waitUntil } = startSoon(now);
  const start = startAt.getTime();
  let end = start + LENGTH;
  while (end > start && day.format(new Date(end)) !== today) end -= 60_000;
  if (day.format(startAt) !== today || end - start < SHORTEST) return null;
  return { startAt, endAt: new Date(end), waitUntil };
}
