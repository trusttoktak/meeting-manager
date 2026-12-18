import { TIMEZONE } from './env.ts';

const DAY = new Intl.DateTimeFormat('en-US', {
  timeZone: TIMEZONE,
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const TIME = new Intl.DateTimeFormat('en-US', {
  timeZone: TIMEZONE,
  hour: 'numeric',
  minute: '2-digit',
});

/** A day from today in the timezone of the browser, as the date field takes it: "Dec 19, 2026" */
export const dayFromToday = (days: number) => DAY.format(new Date(Date.now() + days * 86_400_000));

/** The day of a moment in the timezone of the browser: "Dec 19, 2026" */
export const dayOf = (at: Date) => DAY.format(at);

/** A time as the app shows it: "10:00 AM" */
export const timeOf = (at: Date) => TIME.format(at).replace(/\u202f/g, ' ');

/** A period as the app shows it: "Dec 19, 2026 · 10:00 AM – 11:00 AM" */
export const periodOf = (start: Date, end: Date) => `${DAY.format(start)} · ${timeOf(start)} – ${timeOf(end)}`;
