import type { Meeting, MeetingType } from '../../generated/prisma/client.js';

const TYPE_LABELS: Record<MeetingType, string> = { ONSITE: 'Onsite', ZOOM: 'Zoom', GOOGLE_MEET: 'Google Meet' };

/** RFC 5545 allows at most 75 bytes per line, without the line break. */
const MAX_LINE_BYTES = 75;

/**
 * A calendar file (RFC 5545) with one event. The UID never changes, so that calendar apps can recognise the event.
 * The notes are internal and stay out, because the file may be passed on to the candidate.
 */
export function toCalendarFile(meeting: Meeting): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Candidate Meeting Scheduler//EN',
    'BEGIN:VEVENT',
    `UID:${meeting.id}`,
    `DTSTAMP:${utcTime(meeting.updatedAt)}`,
    `DTSTART:${utcTime(meeting.startAt)}`,
    `DTEND:${utcTime(meeting.endAt)}`,
    `SUMMARY:${escapeText(meeting.title)}`,
    `LOCATION:${TYPE_LABELS[meeting.type]}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map((line) => `${fold(line)}\r\n`).join('');
}

/** For example `20990105T030000Z` */
const utcTime = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');

function escapeText(text: string): string {
  return (
    text
      .replace(/[\\;,]/g, '\\$&')
      .replace(/\r\n|[\r\n]/g, '\\n')
      // Other control characters are not allowed, except the tab.
      .replace(/[^\P{Cc}\t]/gu, '')
  );
}

/** Continues a long line on the next one, after a space. Never splits a character that takes more than one byte. */
function fold(line: string): string {
  let folded = '';
  let lineBytes = 0;
  for (const character of line) {
    const bytes = Buffer.byteLength(character);
    if (lineBytes + bytes > MAX_LINE_BYTES) {
      folded += '\r\n ';
      lineBytes = 1;
    }
    folded += character;
    lineBytes += bytes;
  }
  return folded;
}
