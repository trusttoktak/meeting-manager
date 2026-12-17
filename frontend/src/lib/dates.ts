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

export const formatDay = (value: string) => dayjs(value).format(DAY);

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
