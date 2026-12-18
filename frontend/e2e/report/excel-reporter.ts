import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AUTH_DIR, BASE_URL, findRun, OUT_DIR, RUN_FILE, SHOTS_DIR, TIMEZONE } from '../support/env.ts';
import {
  CLEANUP_NOTE,
  consoleCell,
  folderOf,
  LAYOUT_NOTE,
  LAYOUT_THEMES,
  LAYOUT_WIDTHS,
  layoutOutcome,
  PAGE_NOTE,
  ROLE_NOTE,
  SIZES_NOTE,
  SPEC_NOTE,
  STEP_NOTE,
  stepTitle,
  type LayoutNote,
  type StepNote,
} from '../support/notes.ts';
import { leftOut, resultOf } from './full-run.ts';
import { NOT_TESTED } from './not-tested.ts';
import { reportSheets, type LayoutRow, type Outcome, type PathRow, type StepRow } from './template.ts';
import { workbook } from './xlsx.ts';

/**
 * Writes the Excel report at the end of every run, also when a test fails, from the results of Playwright and the
 * notes that the tests leave. Only the last run is kept.
 */

type Note = TestResult['annotations'][number];

const REPORT = /^e2e-report-.*\.xlsx$/;

const outcomes: Record<TestResult['status'], Outcome> = {
  passed: 'Passed',
  failed: 'Failed',
  timedOut: 'Timed out',
  skipped: 'Skipped',
  interrupted: 'Interrupted',
};

// eslint-disable-next-line no-control-regex -- the colors of a terminal
const plain = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, '');
const firstLine = (text: string | undefined) =>
  plain(text ?? '')
    .split('\n')
    .find((line) => line.trim()) ?? '';
const seconds = (ms: number) => Math.round(ms / 100) / 10;
const pad = (value: number) => String(value).padStart(2, '0');

/** The ID at the start of a title, for sorting: Setup, E2E-1, E2E-2, …, E2E-4.10, Clean-up */
const order = (id: string) => {
  if (id === 'Setup') return [0];
  if (id === 'Clean-up') return [99];
  return id.replace('E2E-', '').split('.').map(Number);
};
const byId = (a: string, b: string) => {
  const [x, y] = [order(a), order(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const diff = (x[i] ?? 0) - (y[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
};

function git(...args: string[]) {
  try {
    return execFileSync('git', args, {
      cwd: import.meta.dirname,
      encoding: 'utf8',
    }).trim();
  } catch {
    return '';
  }
}

export default class ExcelReporter implements Reporter {
  private suite: Suite | undefined;
  private startedAt = new Date();
  private readonly results = new Map<TestCase, TestResult>();
  /** A run that only lists the tests leaves everything as it is. */
  private readonly listing = process.argv.includes('--list');

  printsToStdio() {
    return false;
  }

  onBegin(_config: FullConfig, suite: Suite) {
    this.suite = suite;
    this.startedAt = new Date();
    if (this.listing) return;
    // Only the last run: its pictures, sessions and report.
    for (const dir of [SHOTS_DIR, AUTH_DIR]) rmSync(dir, { recursive: true, force: true });
    rmSync(RUN_FILE, { force: true });
    mkdirSync(OUT_DIR, { recursive: true });
    for (const name of readdirSync(OUT_DIR)) if (REPORT.test(name)) rmSync(path.join(OUT_DIR, name));
  }

  onTestEnd(test: TestCase, result: TestResult) {
    this.results.set(test, result);
  }

  onEnd(result: FullResult) {
    if (this.listing || !this.suite) return;
    const paths: PathRow[] = [];
    const steps: StepRow[] = [];
    const layouts: LayoutRow[] = [];
    let cleanup = 'Did not run';

    for (const test of this.suite.allTests()) {
      const run = this.results.get(test);
      const project = test.parent.project();
      const id = folderOf(test.title);
      const notes = (type: string): Note[] => {
        const own = run?.annotations.filter((note) => note.type === type) ?? [];
        return own.length > 0 ? own : test.annotations.filter((note) => note.type === type);
      };
      const text = (type: string) =>
        notes(type)
          .map((note) => note.description ?? '')
          .join(', ');
      const status: Outcome = run ? outcomes[run.status] : 'Not run';
      const error = firstLine(run?.error?.message);

      const stepNotes = notes(STEP_NOTE).map((note) => JSON.parse(note.description ?? '{}') as StepNote);
      const anyStepFailed = stepNotes.some((note) => run?.steps.find((s) => s.title === stepTitle(note.n, note.action))?.error);
      stepNotes.forEach((note, index) => {
        const ran = run?.steps.find((s) => s.title === stepTitle(note.n, note.action));
        // A timeout stops a step without an error of its own.
        const stopped = !anyStepFailed && status !== 'Passed' && index === stepNotes.length - 1;
        const failed = ran?.error ?? (stopped ? run?.error : undefined);
        steps.push({
          id,
          project: project?.name ?? '',
          n: note.n,
          action: note.action,
          expected: note.expected,
          actual: failed ? firstLine(failed.message) : ran ? 'As expected' : 'Did not run',
          outcome: failed ? (stopped ? status : 'Failed') : ran ? 'Passed' : 'Not run',
          seconds: seconds(ran?.duration ?? 0),
          shot: note.shot,
        });
      });

      // Every size of the page, also those that the test did not reach
      const measured = notes(LAYOUT_NOTE).map((item) => JSON.parse(item.description ?? '{}') as LayoutNote);
      const page = text(PAGE_NOTE);
      const sizes: Array<LayoutNote | { page: string; width: number; theme: string }> = page
        ? LAYOUT_THEMES.flatMap((theme) =>
            LAYOUT_WIDTHS.map((width) => measured.find((note) => note.theme === theme && note.width === width) ?? { page, width, theme }),
          )
        : measured;
      for (const size of sizes) {
        if (!('shot' in size)) {
          layouts.push({
            ...size,
            overflow: 0,
            checked: 0,
            lowest: 'Not measured: the test stopped before this size',
            low: '',
            unmeasured: '',
            consoleErrors: '',
            outcome: 'Not run',
            shot: '',
          });
          continue;
        }
        layouts.push({
          page: size.page,
          width: size.width,
          theme: size.theme,
          overflow: size.overflow,
          checked: size.checked,
          lowest: size.error
            ? `Not measured: ${firstLine(size.error)}`
            : size.lowest
              ? `${size.lowest.ratio}:1 "${size.lowest.text}"`
              : 'No text',
          low: size.low.join('\n'),
          unmeasured: size.unmeasured.join('\n'),
          consoleErrors: consoleCell(size.consoleErrors),
          outcome: layoutOutcome(size),
          shot: size.shot,
        });
      }

      if (id === 'Clean-up') cleanup = run?.status === 'passed' ? text(CLEANUP_NOTE) || 'Done' : `Failed: ${error}`;
      const use = project?.use;
      const last = stepNotes.at(-1);
      // The steps that a path did not reach are not known, so the row says where it stopped.
      const stoppedAt = status !== 'Passed' && run && last ? `Stopped at step ${last.n}, and any steps after it did not run. ` : '';
      paths.push({
        id,
        title: test.title.replace(/^[^:]+:\s*/, ''),
        project: project?.name ?? '',
        size: text(SIZES_NOTE) || (use?.viewport ? `${use.viewport.width}px, ${use.colorScheme ?? 'light'}` : ''),
        role: text(ROLE_NOTE),
        spec: text(SPEC_NOTE),
        steps: stepNotes.length,
        outcome: status,
        seconds: seconds(run?.duration ?? 0),
        error: error ? `${stoppedAt}${error}` : stoppedAt.trim(),
      });
    }

    // Tests that a filter, such as a file name, -g or test.only, left out of this run
    const ran = paths.map(({ id, project }) => ({ id, project }));
    const missing = leftOut(ran);
    const verdict = resultOf({ outcomes: paths.map((row) => row.outcome), leftOut: missing.length, notTested: NOT_TESTED.length, status: result.status });
    for (const { id, project } of missing) {
      paths.push({
        id,
        title: 'Left out of this run',
        project,
        size: '',
        role: '',
        spec: '',
        steps: 0,
        outcome: 'Not run',
        seconds: 0,
        error: 'Not in this run: npm run test:e2e with no file name, -g or test.only runs every test',
      });
    }

    paths.sort((a, b) => byId(a.id, b.id));
    steps.sort((a, b) => byId(a.id, b.id));
    const state = findRun();
    const sha = git('rev-parse', '--short', 'HEAD');
    const changed = git('status', '--porcelain') !== '';
    const minutes = Math.floor(result.duration / 60_000);
    const at = this.startedAt;
    const file = path.join(
      OUT_DIR,
      `e2e-report-${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}-${pad(at.getHours())}${pad(at.getMinutes())}.xlsx`,
    );

    const sheets = reportSheets(
      {
        result: verdict.text,
        passed: verdict.passed,
        startedAt: new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          timeZoneName: 'short',
        }).format(at),
        duration: `${minutes} min ${Math.round((result.duration % 60_000) / 1000)} s`,
        baseUrl: BASE_URL,
        browser: state?.browser ?? 'Unknown: the setup did not finish',
        timezone: TIMEZONE,
        commit: sha ? `${sha}${changed ? ', with changes that are not committed' : ''}` : 'Unknown',
        runId: state?.runId ?? 'Unknown: the setup did not finish',
        cleanup,
      },
      paths,
      steps,
      layouts,
    );
    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(file, workbook(sheets, at));
    // The sessions are not needed after the run.
    rmSync(AUTH_DIR, { recursive: true, force: true });
    console.log(`\nExcel report: ${file}`);
  }
}
