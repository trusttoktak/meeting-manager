import { readFileSync } from 'node:fs';
import path from 'node:path';
import { isPng } from '../report/xlsx.ts';

/** Where a picture is, from the folder of the report and its path in the notes. A step writes it there and the report reads it. */
export const shotFile = (dir: string, shot: string) => path.join(dir, shot);

const readPicture = (file: string) => {
  try {
    return readFileSync(file);
  } catch {
    return undefined;
  }
};

/** A picture of this run, which the report shows in its row, or none when the test could not take it, such as after the page closed */
export function readShot(dir: string, shot: string) {
  return shot ? readPicture(shotFile(dir, shot)) : undefined;
}

/** The kind of note that says which page a step works on, by its place, so that the report finds the picture of it */
export const STEP_PAGE_NOTE = 'e2e-step-page';

export interface StepPageNote {
  n: number;
  place: number;
}

/** What placeOfPage needs of a page of Playwright */
interface OpenPage {
  context(): { browser(): { contexts(): { pages(): unknown[] }[] } | null };
}

/**
 * The place of a page among the open pages of its browser, counted from 0, or -1. When a test fails, Playwright takes a
 * picture of each open page in this order, as test-failed-1.png, test-failed-2.png and so on.
 *
 * Neither the order nor the names are promised by Playwright: they are how @playwright/test 1.66.1, which package.json
 * pins, does it (`_allPages()` and `ArtifactsRecorder`). Read them again before Playwright is upgraded, as a change
 * would put the picture of another page in a row of the report and no test would fail.
 */
export const placeOfPage = (page: OpenPage) =>
  page
    .context()
    .browser()
    ?.contexts()
    .flatMap((context) => context.pages())
    .indexOf(page) ?? -1;

interface Attachment {
  name: string;
  path?: string;
}

/** The picture that Playwright took of the page at this place as its test failed, with `screenshot: 'only-on-failure'` */
export const failureShot = (attachments: readonly Attachment[], place: number) =>
  attachments.find((item) => item.name === 'screenshot' && item.path !== undefined && path.basename(item.path) === `test-failed-${place + 1}.png`)?.path;

/**
 * The picture of a step in the report: its own, taken as the step ended. A step that failed without a whole one, such
 * as when its test ran out of time and closed the page first, shows the one that Playwright took of its page then.
 */
export function stepPicture(dir: string, shot: string, failed: boolean, attachments: readonly Attachment[], place: number | undefined) {
  const own = readShot(dir, shot);
  if (own && isPng(own)) return own;
  if (!failed || place === undefined || place < 0) return undefined;
  const file = failureShot(attachments, place);
  return file ? readPicture(file) : undefined;
}
