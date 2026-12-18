import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Meeting, User } from '../../../src/generated/prisma/client.js';
import { cookieFor, createTestApp, createTestDatabaseClient } from '../../helpers/app.js';
import { createCandidate, createMeeting, createUser, resetDatabase } from '../../helpers/database.js';
import { errorOf } from '../../helpers/http.js';
import { hoursFromNow } from '../../helpers/time.js';

const db = createTestDatabaseClient();
const app = createTestApp(db);
const UNKNOWN_ID = '0b9c1c1e-58a8-4b8e-9a55-0f1f3a2b4c5d';

let dan: User;
let meeting: Meeting;

beforeEach(async () => {
  await resetDatabase(db);
  dan = await createUser(db, 'Dan', { email: 'dan@example.com' });
  meeting = await createMeeting(db, {
    candidateId: (await createCandidate(db, 'Alice', { email: 'alice@example.com' })).id,
    createdById: dan.id,
    interviewerIds: [dan.id],
    title: 'Round 2',
    description: 'Bring a laptop',
    startAt: '2099-01-05T03:00:00.000Z',
    endAt: '2099-01-05T04:30:00.000Z',
  });
});
afterAll(() => db.$disconnect());

const download = (id = meeting.id, user = dan) =>
  request(app).get(`/api/meetings/${id}/ics`).set('Cookie', cookieFor(user));
const change = (data: Partial<Pick<Meeting, 'title' | 'description' | 'type' | 'status'>>) =>
  db.meeting.update({ where: { id: meeting.id }, data });
/** The lines as they are in the file. RFC 5545 ends every line with CRLF. */
const physicalLines = async () => {
  const { text } = await download().expect(200);
  expect(text.endsWith('\r\n')).toBe(true);
  return text.slice(0, -2).split('\r\n');
};
/** The lines after joining the folded ones, as a calendar app reads them. */
const contentLines = async () => (await physicalLines()).join('\r\n').replaceAll('\r\n ', '').split('\r\n');
const valueOf = async (name: string) =>
  (await contentLines()).filter((line) => line.startsWith(`${name}:`)).map((line) => line.slice(name.length + 1));

describe('GET /api/meetings/:id/ics', () => {
  it('answers 401 without a session and 404 to an unknown or malformed id', async () => {
    await request(app).get(`/api/meetings/${meeting.id}/ics`).expect(401);
    for (const id of [UNKNOWN_ID, 'nope']) expect(errorOf(await download(id).expect(404)).code).toBe('NOT_FOUND');
  });

  it('R7: lets both roles download the file', async () => {
    const recruiter = await createUser(db, 'Rin', { role: 'RECRUITER' });
    for (const user of [dan, recruiter]) {
      const response = await download(meeting.id, user);
      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toBe('text/calendar; charset=utf-8');
      expect(response.headers['content-disposition']).toBe('attachment; filename="meeting.ics"');
    }
  });

  it('holds the title, the UTC times and the type, with the meeting id as UID', async () => {
    // DTSTAMP is the last change, so it has to differ from the creation and from now.
    await db.meeting.update({ where: { id: meeting.id }, data: { updatedAt: '2026-01-02T03:04:05.678Z' } });
    expect(await contentLines()).toEqual([
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      expect.stringMatching(/^PRODID:./),
      'BEGIN:VEVENT',
      `UID:${meeting.id}`,
      'DTSTAMP:20260102T030405Z',
      'DTSTART:20990105T030000Z',
      'DTEND:20990105T043000Z',
      'SUMMARY:Round 2',
      'LOCATION:Onsite',
      'END:VEVENT',
      'END:VCALENDAR',
    ]);
  });

  it.each([
    ['ONSITE', 'Onsite'],
    ['ZOOM', 'Zoom'],
    ['GOOGLE_MEET', 'Google Meet'],
  ] as const)('shows %s as %s', async (type, label) => {
    await change({ type });
    expect(await valueOf('LOCATION')).toEqual([label]);
  });

  it('never holds the notes, because the file may be passed on to the candidate', async () => {
    await change({ description: 'Weak at SQL' });
    const { text } = await download().expect(200);
    expect(text).toContain('SUMMARY:Round 2');
    expect(text).not.toMatch(/DESCRIPTION|Weak|SQL/);
  });

  it('escapes special characters, so that the text cannot add lines of its own', async () => {
    const text = 'a, b; c\\d\\n: "e"\r\nEND:VEVENT\nBEGIN:VEVENT\rlast';
    await change({ title: text });
    expect(await valueOf('SUMMARY')).toEqual([
      'a\\, b\\; c\\\\d\\\\n: "e"\\nEND:VEVENT\\nBEGIN:VEVENT\\nlast',
    ]);
    expect(await contentLines()).toHaveLength(12);
  });

  it('drops control characters, which RFC 5545 does not allow, but keeps tabs', async () => {
    await change({ title: 'a\u0007b\u001b\u007fc\td' });
    expect(await valueOf('SUMMARY')).toEqual(['abc\td']);
  });

  it('folds lines after 75 bytes and not earlier', async () => {
    const fits = 'x'.repeat(75 - 'SUMMARY:'.length);
    await change({ title: fits });
    expect(await physicalLines()).toContain(`SUMMARY:${fits}`);
    await change({ title: `${fits}yz` });
    expect((await physicalLines()).join('|')).toContain(`|SUMMARY:${fits}| yz|`);
  });

  it('counts both bytes of an escape when it folds a line', async () => {
    // The escaped comma would take bytes 75 and 76 of the line, so a fold has to fall at or before it.
    const [before, after] = ['x'.repeat(75 - 'SUMMARY:'.length - 1), 'y'.repeat(10)];
    await change({ title: `${before},${after}` });
    const lines = await physicalLines();
    expect(Math.max(...lines.map((line) => Buffer.byteLength(line)))).toBeLessThanOrEqual(75);
    expect(await valueOf('SUMMARY')).toEqual([`${before}\\,${after}`]);
  });

  it.each([
    ['Thai', 'สัมภาษณ์รอบที่สอง '.repeat(11).trim()],
    ['emoji', `x${'👩‍💻🎉'.repeat(28)}`],
  ])('folds long %s text without breaking a character', async (_case, title) => {
    await change({ title });
    const lines = await physicalLines();
    expect(Math.max(...lines.map((line) => Buffer.byteLength(line)))).toBeLessThanOrEqual(75);
    expect(await valueOf('SUMMARY')).toEqual([title]);
  });

  it('R4: answers 409 MEETING_CANCELLED to a cancelled meeting', async () => {
    await change({ status: 'CANCELLED' });
    expect(errorOf(await download().expect(409)).code).toBe('MEETING_CANCELLED');
  });

  it('still works for a meeting that has ended', async () => {
    await db.meeting.update({
      where: { id: meeting.id },
      data: { startAt: hoursFromNow(-2), endAt: hoursFromNow(-1) },
    });
    await download().expect(200);
  });
});
