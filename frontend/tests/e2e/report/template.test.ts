import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { reportSheets, type LayoutRow, type StepRow, type Summary } from '../../../e2e/report/template';
import { workbook, type Cell, type Sheet } from '../../../e2e/report/xlsx';
import { png } from './png';

const summary: Summary = {
  result: 'Passed',
  passed: true,
  startedAt: 'Dec 18, 2026, 2:18 PM GMT+7',
  duration: '4 min 9 s',
  baseUrl: 'http://localhost:8080',
  browser: 'chromium',
  timezone: 'Asia/Bangkok',
  commit: 'abc1234',
  runId: 'abcdef',
  cleanup: 'Done',
};

const picture = png(1280, 720);

const step: StepRow = {
  id: 'E2E-2',
  project: 'desktop',
  n: 3,
  action: 'Press Book Meeting',
  expected: '"Meeting booked" (SPEC 4.3)',
  actual: 'As expected',
  outcome: 'Passed',
  seconds: 1.2,
  png: picture,
};

const measured: LayoutRow = {
  page: 'Team',
  width: 768,
  theme: 'dark',
  overflow: 0,
  checked: 40,
  lowest: '5.1:1 "Team"',
  low: '',
  unmeasured: '',
  consoleErrors: 'None',
  outcome: 'Passed',
  png: picture,
};

const notRun: LayoutRow = { ...measured, width: 1280, lowest: 'Not measured: the test stopped before this size', outcome: 'Not run', png: undefined };

const sheetNamed = (sheets: Sheet[], name: string) => {
  const sheet = sheets.find((item) => item.name === name);
  if (!sheet) throw new Error(`No sheet ${name}`);
  return sheet;
};

/** The cell of a row under a header */
const cellUnder = (sheet: Sheet, header: string, row: number): Cell => {
  const index = sheet.columns.findIndex((item) => item.header === header);
  const raw = sheet.rows[row]?.[index];
  return typeof raw === 'object' ? raw : { value: raw ?? '' };
};

/** The text of every XML part of a workbook, in one string */
function xmlOf(zip: Buffer) {
  const texts: string[] = [];
  for (let at = 0; zip.readUInt32LE(at) === 0x04034b50; ) {
    const method = zip.readUInt16LE(at + 8);
    const size = zip.readUInt32LE(at + 18);
    const nameLength = zip.readUInt16LE(at + 26);
    const start = at + 30 + nameLength + zip.readUInt16LE(at + 28);
    const name = zip.toString('utf8', at + 30, at + 30 + nameLength);
    const data = zip.subarray(start, start + size);
    if (name.endsWith('.xml') || name.endsWith('.rels')) texts.push((method === 0 ? data : inflateRawSync(data)).toString('utf8'));
    at = start + size;
  }
  return texts.join('\n');
}

describe('reportSheets', () => {
  it('shows the picture of each step beside its row, in its last column, and no column of picture files (SPEC 10)', () => {
    const steps = sheetNamed(reportSheets(summary, [], [step], []), 'Steps');
    expect(cellUnder(steps, 'Picture', 0).picture).toEqual({ png: picture, description: 'E2E-2 (desktop), step 3: Press Book Meeting' });
    expect(steps.columns.at(-1)?.header).toBe('Picture');
    expect(steps.columns.map((item) => item.header)).not.toContain('Picture file');
  });

  it('tells apart the pictures of the same step in two projects, for a screen reader', () => {
    const phone = { ...step, project: 'phone-dark' };
    const steps = sheetNamed(reportSheets(summary, [], [step, phone], []), 'Steps');
    const descriptions = [0, 1].map((row) => cellUnder(steps, 'Picture', row).picture?.description);
    expect(new Set(descriptions).size).toBe(2);
  });

  it('shows the picture of each size that was measured, and none beside a size that did not run (SPEC 10)', () => {
    const layout = sheetNamed(reportSheets(summary, [], [], [measured, notRun]), 'Layout');
    expect(cellUnder(layout, 'Picture', 0).picture).toEqual({ png: picture, description: 'Team at 768px, dark' });
    expect(cellUnder(layout, 'Picture', 1).picture).toBeUndefined();
    expect(cellUnder(layout, 'Picture', 1).value).toBe('None');
    expect(layout.columns.at(-1)?.header).toBe('Picture');
    expect(layout.columns.map((item) => item.header)).not.toContain('Picture file');
  });

  it('puts no link in the report, as the file is kept without the folder of pictures beside it', () => {
    // The reporter knows where each picture was saved, and the report must still not point at it.
    const savedStep = Object.assign({}, step, { shot: 'shots/desktop/E2E-2/03-press-book-meeting.png' });
    const savedSize = Object.assign({}, measured, { shot: 'shots/desktop/E2E-4.7/team-768-dark.png' });
    const xml = xmlOf(workbook(reportSheets(summary, [], [savedStep], [savedSize, notRun])));
    // Both pictures are drawn, so the parts that point at them are in what is checked.
    expect(xml.match(/<xdr:pic>/g)).toHaveLength(2);
    expect(xml).not.toContain('hyperlink');
    expect(xml).not.toContain('shots/');
  });

  it('says that the step had no picture when its file could not be read', () => {
    const steps = sheetNamed(reportSheets(summary, [], [{ ...step, png: undefined }], []), 'Steps');
    expect(cellUnder(steps, 'Picture', 0).picture).toBeUndefined();
    expect(cellUnder(steps, 'Picture', 0).value).toBe('None');
  });

  it('says None where the file of a picture is empty or not a PNG, such as one cut off when its run was stopped', () => {
    const whole = png(1280, 720);
    const empty = Buffer.alloc(0);
    const cutEarly = whole.subarray(0, 20);
    // Its size can be read, but the end of the picture is missing.
    const cutLate = whole.subarray(0, whole.length - 6);
    const sheets = reportSheets(summary, [], [{ ...step, png: empty }, { ...step, png: cutEarly }, { ...step, png: cutLate }], [{ ...measured, png: cutLate }]);
    for (const [name, row] of [
      ['Steps', 0],
      ['Steps', 1],
      ['Steps', 2],
      ['Layout', 0],
    ] as const) {
      const cell = cellUnder(sheetNamed(sheets, name), 'Picture', row);
      expect(cell.picture, `${name} ${row}`).toBeUndefined();
      expect(cell.value, `${name} ${row}`).toBe('None');
    }
  });

  it('says on the summary that the pictures are in the file, at full size, and points at no file outside it', () => {
    const rows = sheetNamed(reportSheets(summary, [], [], []), 'Summary').rows;
    const pictures = rows.find((row) => {
      const first = row[0];
      return typeof first === 'object' && first.value === 'Pictures';
    });
    const second = pictures?.[1];
    const text = String(typeof second === 'object' ? second.value : (second ?? ''));
    expect(text).toContain('beside its row');
    expect(text).toContain('full size');
    expect(text).not.toMatch(/shots|Picture file|link/i);
    // A step that ran out of time shows the page as it failed.
    expect(text).toContain('ran out of time');
    expect(text).not.toContain('after the page had closed');
    // Some rows have none, and the summary must not say that every row has one.
    expect(text).toContain('None');
    expect(text).toContain('a size that did not run, or a step or size whose picture could not be taken');
    // Each picture waits for its page to finish loading, and a page that does not fails its step (SPEC 10).
    expect(text).toContain('finished loading');
    expect(text).toContain('still loading after 15 s');
  });
});
