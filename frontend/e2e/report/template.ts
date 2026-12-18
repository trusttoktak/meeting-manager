import { LOADING_TIMEOUT } from '../support/loading.ts';
import { NOT_TESTED } from './not-tested.ts';
import { isPng, type Cell, type Sheet } from './xlsx.ts';

/** The form of the report of this project: its sheets, their columns and what each row says */

export type Outcome = 'Passed' | 'Failed' | 'Timed out' | 'Skipped' | 'Interrupted' | 'Not run';

export interface PathRow {
  id: string;
  title: string;
  project: string;
  size: string;
  role: string;
  spec: string;
  steps: number;
  outcome: Outcome;
  seconds: number;
  error: string;
}

export interface StepRow {
  id: string;
  project: string;
  n: number;
  action: string;
  expected: string;
  actual: string;
  outcome: Outcome;
  seconds: number;
  /** The picture of the step, taken when it ended, also when it failed. None when it could not be read. */
  png?: Uint8Array;
}

export interface LayoutRow {
  page: string;
  width: number;
  theme: string;
  overflow: number;
  checked: number;
  lowest: string;
  low: string;
  unmeasured: string;
  consoleErrors: string;
  outcome: Outcome;
  /** The picture of the page at this size. None when the size did not run. */
  png?: Uint8Array;
}

export interface Summary {
  /** Such as "Passed, with 9 items not tested (see Not tested)" */
  result: string;
  passed: boolean;
  startedAt: string;
  duration: string;
  baseUrl: string;
  browser: string;
  timezone: string;
  commit: string;
  runId: string;
  cleanup: string;
}

const outcome = (value: Outcome): Cell => ({
  value,
  style: value === 'Passed' ? 'passed' : value === 'Skipped' || value === 'Not run' ? 'skipped' : 'failed',
});

/** A picture shown in its row, which keeps its full size in the file, or None when there is no whole one (SPEC 10) */
const picture = (png: Uint8Array | undefined, description: string): Cell =>
  png && isPng(png) ? { value: '', picture: { png, description } } : { value: 'None' };

/** Wide enough for a picture of 300 pixels, which shows a whole page in its row */
const PICTURE_COLUMN = { header: 'Picture', width: 46 };

/** "3 passed, 1 failed" */
export const tally = (outcomes: Outcome[]) => {
  const counts = new Map<Outcome, number>();
  for (const value of outcomes) counts.set(value, (counts.get(value) ?? 0) + 1);
  return outcomes.length === 0 ? 'None' : [...counts].map(([value, count]) => `${count} ${value.toLowerCase()}`).join(', ');
};

export function reportSheets(summary: Summary, paths: PathRow[], steps: StepRow[], layouts: LayoutRow[]): Sheet[] {
  const label = (text: string): Cell => ({ value: text, style: 'label' });
  return [
    {
      name: 'Summary',
      plain: true,
      columns: [
        { header: '', width: 26 },
        { header: '', width: 100 },
      ],
      rows: [
        [
          {
            value: 'Candidate Meeting Scheduler: end-to-end tests',
            style: 'title',
          },
        ],
        [],
        [
          label('Result'),
          {
            value: summary.result,
            style: summary.passed ? 'passed' : 'failed',
          },
        ],
        [label('Paths'), tally(paths.map((row) => row.outcome))],
        [label('Steps'), tally(steps.map((row) => row.outcome))],
        [label('Layout checks'), tally(layouts.map((row) => row.outcome))],
        [label('Not tested'), `${NOT_TESTED.length} items, with the reason and who checks them instead, on the Not tested sheet`],
        [],
        [label('Started'), summary.startedAt],
        [label('Duration'), summary.duration],
        [label('App'), `${summary.baseUrl}: on this machine, and served by nginx as Docker Compose runs it, which Setup checks first`],
        [label('Browser'), summary.browser],
        [label('Timezone of the browser'), summary.timezone],
        [label('Commit'), summary.commit],
        [label('Run ID'), `${summary.runId} (in the name or email of everything that the tests made, after "e2e-")`],
        [label('Clean-up'), summary.cleanup],
        [],
        [label('Expected results'), 'Written from SPEC in the tests, with the section in each row. Not taken from what the app did.'],
        [
          label('Names of elements'),
          'The tests find elements by role and name, as a screen reader gives them. SPEC 4 asks that a name starts with the text that is shown. The rest of a name, such as "Role of <name>", "View Details: …" or "Feedback: <title>, <start>", is the form that the app uses.',
        ],
        [
          label('How layout is checked'),
          'Before E2E-4 measures the app, its checks must find the faults of a test page: a text too light, a text beside a disabled button, a page and a box that scroll sideways, an error in the console, a console.assert that fails, an error that the page throws, and a request that the server refuses.',
        ],
        [
          label('Pictures'),
          `Each step and each layout check shows its picture beside its row, in this file. Each picture is taken once its page has finished loading: a step or size whose page was still loading after ${LOADING_TIMEOUT / 1000} s failed. A step that failed shows the page as it failed, also when its test ran out of time. A row says None where there is no picture: a size that did not run, or a step or size whose picture could not be taken. The file keeps each picture at full size: drag a corner of a picture to make it larger.`,
        ],
      ],
    },
    {
      name: 'Paths',
      columns: [
        { header: 'ID', width: 10 },
        { header: 'Path', width: 50 },
        { header: 'Project', width: 12 },
        { header: 'Window and theme', width: 24 },
        { header: 'Who', width: 24 },
        { header: 'SPEC', width: 18 },
        { header: 'Steps', width: 8 },
        { header: 'Result', width: 12 },
        { header: 'Seconds', width: 10 },
        { header: 'Error', width: 70 },
      ],
      rows: paths.map((row) => [
        row.id,
        row.title,
        row.project,
        row.size,
        row.role,
        row.spec,
        row.steps,
        outcome(row.outcome),
        row.seconds,
        row.error,
      ]),
    },
    {
      name: 'Steps',
      columns: [
        { header: 'ID', width: 10 },
        { header: 'Project', width: 12 },
        { header: 'Step', width: 7 },
        { header: 'What the user does', width: 45 },
        { header: 'Expected (SPEC)', width: 60 },
        { header: 'Actual', width: 50 },
        { header: 'Result', width: 12 },
        { header: 'Seconds', width: 10 },
        PICTURE_COLUMN,
      ],
      rows: steps.map((row) => [
        row.id,
        row.project,
        row.n,
        row.action,
        row.expected,
        row.actual,
        outcome(row.outcome),
        row.seconds,
        picture(row.png, `${row.id} (${row.project}), step ${row.n}: ${row.action}`),
      ]),
    },
    {
      name: 'Layout',
      columns: [
        { header: 'Page', width: 20 },
        { header: 'Width', width: 8 },
        { header: 'Theme', width: 8 },
        { header: 'Side scroll (px)', width: 14 },
        { header: 'Texts checked', width: 10 },
        { header: 'Lowest contrast', width: 36 },
        { header: 'Below 4.5:1', width: 60 },
        { header: 'Not measured (on an image)', width: 30 },
        { header: 'Errors in the console', width: 50 },
        { header: 'Result', width: 12 },
        PICTURE_COLUMN,
      ],
      rows: layouts.map((row) => [
        row.page,
        row.width,
        row.theme,
        row.overflow,
        row.checked,
        row.lowest,
        row.low,
        row.unmeasured,
        row.consoleErrors,
        outcome(row.outcome),
        picture(row.png, `${row.page} at ${row.width}px, ${row.theme}`),
      ]),
    },
    {
      name: 'Not tested',
      columns: [
        { header: 'What', width: 55 },
        { header: 'Why', width: 55 },
        { header: 'Who checks it instead', width: 34 },
        { header: 'Covered by', width: 45 },
      ],
      rows: NOT_TESTED.map((row) => [row.item, row.reason, row.who, row.coveredBy]),
    },
  ];
}
