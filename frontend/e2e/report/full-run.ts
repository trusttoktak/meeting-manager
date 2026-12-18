/**
 * Every test of a full run, so that the report of a run that leaves some out, such as with a file name, -g or
 * test.only, does not read as a pass (SPEC 10). A unit test keeps it the same as what Playwright finds.
 */

/** One test, by the ID at the start of its title and its project */
export interface RunEntry {
  id: string;
  project: string;
}

const LAYOUT_PAGES = 11;

export const FULL_RUN: RunEntry[] = [
  { id: 'Setup', project: 'setup' },
  { id: 'E2E-1', project: 'desktop' },
  { id: 'E2E-2', project: 'desktop' },
  { id: 'E2E-2', project: 'phone-dark' },
  { id: 'E2E-3', project: 'desktop' },
  ...Array.from({ length: LAYOUT_PAGES }, (_, i) => ({ id: `E2E-4.${i + 1}`, project: 'desktop' })),
  { id: 'Clean-up', project: 'cleanup' },
];

/** The tests of a full run that are not among those that ran */
export const leftOut = (ran: RunEntry[]) =>
  FULL_RUN.filter((entry) => !ran.some((test) => test.id === entry.id && test.project === entry.project));

interface Run {
  /** The outcome of each test that ran, such as "Passed" */
  outcomes: string[];
  /** How many tests of a full run were left out */
  leftOut: number;
  /** How many items the report lists as not tested */
  notTested: number;
  /** How Playwright ended the run, such as "passed" or "interrupted" */
  status: string;
}

/** The first line of the summary: a pass only for a full run that Playwright finished and where every test passed */
export function resultOf({ outcomes, leftOut, notTested, status }: Run) {
  const failed = outcomes.filter((outcome) => outcome !== 'Passed').length;
  if (leftOut > 0) {
    const partial = `Not a full run: ${leftOut} of ${FULL_RUN.length} tests were left out, so it does not show that the app passes`;
    return {
      passed: false,
      text: failed > 0 ? `${partial}. ${failed} of ${outcomes.length} tests that ran did not pass.` : partial,
    };
  }
  if (status === 'passed' && failed === 0) return { passed: true, text: `Passed, with ${notTested} items not tested (see Not tested)` };
  if (failed === 0) return { passed: false, text: `Failed: Playwright ended the run as ${status}` };
  return { passed: false, text: `Failed: ${failed} of ${outcomes.length} tests did not pass (${status})` };
}
