import dayjs, { type Dayjs } from 'dayjs';

/** The API speaks UTC. The app shows the timezone of the browser (SPEC 4.2). */

export const DAY = 'MMM D, YYYY';
export const TIME = 'h:mm A';

/** Such as "Dec 18, 2026 · 10:00 AM – 11:00 AM". Names the second day too when it is another one. */
export function formatPeriod(startAt: string, endAt: string) {
  const start = dayjs(startAt);
  const end = dayjs(endAt);
  return `${start.format(`${DAY} · ${TIME}`)} – ${end.format(end.isSame(start, 'day') ? TIME : `${DAY} · ${TIME}`)}`;
}

export const formatDay = (value: string | Dayjs) => dayjs(value).format(DAY);

/** Such as "December 2026" */
export const formatMonth = (date: Dayjs) => date.format('MMMM YYYY');

/** Such as "Thu, Dec 17, 2026" */
export const formatWeekday = (date: Dayjs) => date.format(`ddd, ${DAY}`);

/** Such as "10:00 AM – 11:00 AM", under the heading of a day. Names the second day when it is another one. */
export function formatTimes(startAt: string, endAt: string) {
  const start = dayjs(startAt);
  const end = dayjs(endAt);
  return `${start.format(TIME)} – ${end.format(end.isSame(start, 'day') ? TIME : `${DAY} · ${TIME}`)}`;
}

/** A day in the address, such as "2026-12-17", in the timezone of the browser */
export const DATE_PARAM = 'YYYY-MM-DD';

/** The day of a moment in the timezone of the browser, as in the address, such as "2026-12-17" */
export const toDateParam = (value: string | Dayjs) => dayjs(value).format(DATE_PARAM);

/** The day of an address, or null when it is not a real day in that form */
export function parseDateParam(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = dayjs(value);
  // A day that does not exist, such as Feb 30, rolls over into another one.
  return date.isValid() && date.format(DATE_PARAM) === value ? date : null;
}

/** The six weeks that the calendar shows for the month of a day, from the Sunday on or before the 1st */
export function monthGrid(date: Dayjs) {
  const start = date.startOf('month').startOf('week');
  return { start, end: start.add(6, 'week') };
}

/** Such as "Dec 17, 2026 · 8:30 PM" */
export const formatDateTime = (value: string) => dayjs(value).format(`${DAY} · ${TIME}`);

/** Short, for a list of changes that names the year itself. Such as "Dec 17, 10:00 AM" */
export const formatMoment = (value: string) => dayjs(value).format(`MMM D, ${TIME}`);

const zoneFormat = () => new Intl.DateTimeFormat('en-US', { timeZoneName: 'shortOffset' });
const offsetOn = (day: Date) => zoneFormat().formatToParts(day).find(({ type }) => type === 'timeZoneName')?.value;

/** With the offset of that day at the end, for a dialog that covers the note about the timezone (SPEC 5) */
export const formatPeriodWithOffset = (startAt: string, endAt: string) =>
  `${formatPeriod(startAt, endAt)} (${offsetOn(new Date(startAt))})`;

/** The moment of a time of day on a date, for the API */
export const atTime = (date: Dayjs, time: Dayjs) =>
  date.hour(time.hour()).minute(time.minute()).second(0).millisecond(0).toISOString();

/** Such as "Times shown in Asia/Bangkok (GMT+7)", with the offset of today. Goes above the times of a page (SPEC 5). */
export const timezoneNote = () => `Times shown in ${zoneFormat().resolvedOptions().timeZone} (${offsetOn(new Date())})`;
