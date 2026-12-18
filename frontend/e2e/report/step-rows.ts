import { STEP_NOTE, stepTitle, type StepNote } from '../support/notes.ts';
import { STEP_PAGE_NOTE, stepPicture, type StepPageNote } from '../support/shots.ts';
import type { Outcome, StepRow } from './template.ts';

// eslint-disable-next-line no-control-regex -- the colors of a terminal
const plain = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, '');
/** The first line of a message that is not empty, without the colors of a terminal */
export const firstLine = (text: string | undefined) =>
  plain(text ?? '')
    .split('\n')
    .find((line) => line.trim()) ?? '';
export const seconds = (ms: number) => Math.round(ms / 100) / 10;

interface Failure {
  message?: string;
}

/** How a test ran, as Playwright gives it: its steps, its error and what it attached, such as its pictures as it failed */
interface Run {
  steps: readonly { title: string; error?: Failure; duration: number }[];
  error?: Failure;
  attachments: readonly { name: string; path?: string }[];
}

interface StepsOf {
  /** The ID of the test, such as E2E-3 */
  id: string;
  project: string;
  /** The notes of a type that the test left */
  notes: (type: string) => readonly { description?: string }[];
  status: Outcome;
  /** None when the test did not run */
  run: Run | undefined;
  /** The folder of the report, where the pictures of the steps are */
  outDir: string;
}

/**
 * The rows of the steps of a test, each with its picture (SPEC 10). A step that failed without a picture of its own, as
 * when its test ran out of time, shows the picture that Playwright took of its page as the test failed.
 */
export function stepRows({ id, project, notes, status, run, outDir }: StepsOf): StepRow[] {
  const stepNotes = notes(STEP_NOTE).map((note) => JSON.parse(note.description ?? '{}') as StepNote);
  const ranOf = (note: StepNote) => run?.steps.find((s) => s.title === stepTitle(note.n, note.action));
  const anyStepFailed = stepNotes.some((note) => ranOf(note)?.error);
  const places = new Map(
    notes(STEP_PAGE_NOTE).map((item) => {
      const { n, place } = JSON.parse(item.description ?? '{}') as StepPageNote;
      return [n, place];
    }),
  );
  return stepNotes.map((note, index) => {
    const ran = ranOf(note);
    // A timeout stops a step without an error of its own.
    const stopped = !anyStepFailed && status !== 'Passed' && index === stepNotes.length - 1;
    const failed = ran?.error ?? (stopped ? run?.error : undefined);
    return {
      id,
      project,
      n: note.n,
      action: note.action,
      expected: note.expected,
      actual: failed ? firstLine(failed.message) : ran ? 'As expected' : 'Did not run',
      outcome: failed ? (stopped ? status : 'Failed') : ran ? 'Passed' : 'Not run',
      seconds: seconds(ran?.duration ?? 0),
      png: stepPicture(outDir, note.shot, Boolean(failed), run?.attachments ?? [], places.get(note.n)),
    };
  });
}
