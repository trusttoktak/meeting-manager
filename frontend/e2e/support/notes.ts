/** What the tests leave in their annotations for the report */

/** One step of a path */
export const STEP_NOTE = 'e2e-step';

export interface StepNote {
  /** Also the start of the title of the step in the results of Playwright */
  n: number;
  action: string;
  expected: string;
  /** Relative to the folder of the report */
  shot: string;
}

/** One page at one width in one theme (E2E-4) */
export const LAYOUT_NOTE = 'e2e-layout';
/** The page of a test of E2E-4, so that the report has a row for every size even when the test stops early */
export const PAGE_NOTE = 'e2e-page';

/** Every page is measured at these widths in both themes (SPEC 10) */
export const LAYOUT_WIDTHS = [360, 768, 1280] as const;
export const LAYOUT_THEMES = ['light', 'dark'] as const;

export interface LayoutNote {
  page: string;
  width: number;
  theme: 'light' | 'dark';
  /** Pixels past the right edge: 0 when the page does not scroll sideways */
  overflow: number;
  checked: number;
  lowest: { text: string; ratio: number } | null;
  /** Texts below 4.5:1, as "text (ratio, color on background)" */
  low: string[];
  unmeasured: string[];
  shot: string;
  /** Why the page could not be measured at this size, such as a heading that did not come */
  error?: string;
  /** Errors in the console, and errors that the page threw, from the start of this size */
  consoleErrors: string[];
}

/**
 * One page at one width in one theme passes when nothing goes past the right edge, every text reads clearly and nothing
 * went wrong in the console. A page where no text could be measured shows nothing about its texts, so it fails, as in
 * the test.
 */
export const layoutOutcome = (
  note: Pick<LayoutNote, 'overflow' | 'checked' | 'low' | 'error'> & Partial<Pick<LayoutNote, 'consoleErrors'>>,
): 'Passed' | 'Failed' =>
  !note.error && note.overflow === 0 && note.low.length === 0 && note.checked > 0 && !note.consoleErrors?.length ? 'Passed' : 'Failed';

/** The errors in the console of a size that was measured: "None" when there were none, so that it reads apart from a size that did not run */
export const consoleCell = (errors: string[]) => errors.join('\n') || 'None';

/** Who acts in a test, as a static annotation */
export const ROLE_NOTE = 'role';
/** What the test covers in SPEC */
export const SPEC_NOTE = 'spec';
/** The sizes and themes of a test that sets its own, instead of those of its project */
export const SIZES_NOTE = 'sizes';
/** What the clean-up did */
export const CLEANUP_NOTE = 'cleanup';

/** The note of the clean-up, for the summary of the report */
export const cleanupNote = (meetings: number, accounts: number) =>
  `Deleted ${count(meetings, 'meeting')} of e2e- candidates and disabled ${count(accounts, 'e2e- account')}. ` +
  'Accounts and candidates cannot be deleted through the API.';

const count = (n: number, thing: string) => `${n} ${n === 1 ? thing : `${thing}s`}`;

/** The title of step n in the results, which the report matches with its note */
export const stepTitle = (n: number, action: string) => `${n}. ${action}`;

/** A folder for the pictures of a test, from the ID at the start of its title, such as "E2E-2" */
export const folderOf = (title: string) => /^(E2E-[\d.]+|Setup|Clean-up)/.exec(title)?.[1] ?? 'other';
