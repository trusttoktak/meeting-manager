import dayjs from 'dayjs';

/** The API speaks UTC. The app shows the timezone of the browser (SPEC 4.2). */

const DAY = 'MMM D, YYYY';
const TIME = 'h:mm A';

/** Such as "Dec 18, 2026 · 10:00 AM – 11:00 AM". Names the second day too when it is another one. */
export function formatPeriod(startAt: string, endAt: string) {
  const start = dayjs(startAt);
  const end = dayjs(endAt);
  return `${start.format(`${DAY} · ${TIME}`)} – ${end.format(end.isSame(start, 'day') ? TIME : `${DAY} · ${TIME}`)}`;
}

/** Such as "Times shown in Asia/Bangkok (GMT+7)", with the offset of today. Goes above the times of a page (SPEC 5). */
export function timezoneNote() {
  const format = new Intl.DateTimeFormat('en-US', { timeZoneName: 'shortOffset' });
  const offset = format.formatToParts(new Date()).find(({ type }) => type === 'timeZoneName')?.value;
  return `Times shown in ${format.resolvedOptions().timeZone} (${offset})`;
}
