import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { STEP_NOTE, stepTitle, type StepNote } from '../../../e2e/support/notes';
import { STEP_PAGE_NOTE, type StepPageNote } from '../../../e2e/support/shots';
import { stepRows } from '../../../e2e/report/step-rows';
import { png } from './png';

/** Two steps of E2E-3 on the second page of the run, as the notes of the test leave them */
const STEPS: StepNote[] = [
  { n: 1, action: 'Open the dashboard', expected: 'The meeting is in Upcoming (SPEC 4.2)', shot: 'shots/desktop/E2E-3/01-open-the-dashboard.png' },
  { n: 2, action: 'Open My Calendar', expected: 'Today is chosen (SPEC 4.9)', shot: 'shots/desktop/E2E-3/02-open-my-calendar.png' },
];
const PLACES: StepPageNote[] = [
  { n: 1, place: 1 },
  { n: 2, place: 1 },
];

const OWN = png(10, 10);
const FIRST_PAGE = png(20, 20);
const SECOND_PAGE = png(30, 30);

describe('stepRows: the rows of the Steps sheet, each with its picture (SPEC 10)', () => {
  let dir = '';
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  /** A run of the test: the first step took its own picture, and Playwright took one of each page as the test failed */
  const run = (second: { error?: { message: string } }, places: StepPageNote[] = PLACES) => {
    dir = mkdtempSync(path.join(tmpdir(), 'e2e-rows-'));
    const own = path.join(dir, STEPS[0]?.shot ?? '');
    mkdirSync(path.dirname(own), { recursive: true });
    writeFileSync(own, OWN);
    const failedDir = path.join(dir, 'candidate-E2E-3-desktop');
    mkdirSync(failedDir, { recursive: true });
    writeFileSync(path.join(failedDir, 'test-failed-1.png'), FIRST_PAGE);
    writeFileSync(path.join(failedDir, 'test-failed-2.png'), SECOND_PAGE);
    const notes = [
      ...STEPS.map((note) => ({ type: STEP_NOTE, description: JSON.stringify(note) })),
      ...places.map((place) => ({ type: STEP_PAGE_NOTE, description: JSON.stringify(place) })),
    ];
    return {
      id: 'E2E-3',
      project: 'desktop',
      notes: (type: string) => notes.filter((note) => note.type === type),
      outDir: dir,
      run: {
        error: { message: 'Test timeout of 90000ms exceeded.' },
        steps: [
          { title: stepTitle(1, 'Open the dashboard'), duration: 2_000 },
          { title: stepTitle(2, 'Open My Calendar'), duration: 88_000, ...second },
        ],
        attachments: [
          { name: 'screenshot', path: path.join(failedDir, 'test-failed-1.png') },
          { name: 'screenshot', path: path.join(failedDir, 'test-failed-2.png') },
        ],
      },
    };
  };

  it('shows the page of a step that ran out of time as Playwright took it when the test failed', () => {
    const rows = stepRows({ ...run({}), status: 'Timed out' });
    expect(rows.map((row) => [row.n, row.outcome, row.actual])).toEqual([
      [1, 'Passed', 'As expected'],
      [2, 'Timed out', 'Test timeout of 90000ms exceeded.'],
    ]);
    expect(Buffer.from(rows[0]?.png ?? [])).toEqual(OWN);
    expect(Buffer.from(rows[1]?.png ?? [])).toEqual(SECOND_PAGE);
  });

  it('keeps the own picture of a step that failed and could take it', () => {
    const own = run({ error: { message: 'Meeting booked was not shown' } });
    writeFileSync(path.join(dir, STEPS[1]?.shot ?? ''), OWN);
    const rows = stepRows({ ...own, status: 'Failed' });
    expect(rows[1]?.outcome).toBe('Failed');
    expect(Buffer.from(rows[1]?.png ?? [])).toEqual(OWN);
  });

  it('says None for a step that ran out of time without the place of its page, rather than show another page', () => {
    const rows = stepRows({ ...run({}, []), status: 'Timed out' });
    expect(rows.map((row) => [row.n, row.outcome])).toEqual([
      [1, 'Passed'],
      [2, 'Timed out'],
    ]);
    expect(rows[1]?.png).toBeUndefined();
  });
});
