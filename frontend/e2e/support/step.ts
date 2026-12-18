import { test, type Page } from '@playwright/test';
import path from 'node:path';
import { OUT_DIR } from './env.ts';
import { pictureOnceLoaded } from './loading.ts';
import { folderOf, STEP_NOTE, stepTitle, type StepNote } from './notes.ts';
import { placeOfPage, shotFile, STEP_PAGE_NOTE, type StepPageNote } from './shots.ts';

const counts = new Map<string, number>();

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);

/** Where a picture of the test that runs goes, relative to the folder of the report */
export const shotPath = (name: string) => {
  const info = test.info();
  return path.posix.join('shots', info.project.name, folderOf(info.title), `${slug(name)}.png`);
};

/**
 * Lets what moves come to rest, such as a dialog that opens just as a step fails, so the picture shows where the page
 * ends up. antd starts its animations a frame or two after the change, and a spinner never ends, so it waits two frames
 * and then for the animations that end, at most a second.
 */
const settle = (page: Page) =>
  page
    .evaluate(async () => {
      const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));
      await frame();
      await frame();
      const ending = document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity);
      await Promise.race([
        Promise.all(ending.map((animation) => animation.finished.catch(() => undefined))),
        new Promise<void>((done) => setTimeout(done, 1000)),
      ]);
    })
    .catch(() => undefined);

/**
 * Takes a picture of the whole page, from its top, so that the header that stays on top is at the top of the picture
 * and not over the middle of it. False when there is no page any more, such as after a timeout.
 */
export const takeShot = async (page: Page, shot: string) => {
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => undefined);
  await settle(page);
  return page.screenshot({ path: shotFile(OUT_DIR, shot), fullPage: true }).then(
    () => true,
    () => false,
  );
};

/**
 * One thing that the user does. It ends with a picture of the page once the page has finished loading, and fails when
 * it does not (SPEC 10). A step that fails gets its picture at once. It leaves a note for the report: what was done,
 * what SPEC says should happen and where the picture is.
 *
 * A step opens and closes no page or context: open them between steps. The report finds the picture of a step that ran
 * out of time by the place of its page among the open pages, as it was when the step started.
 */
export async function step(page: Page, action: string, expected: string, body: () => Promise<void>) {
  const info = test.info();
  const n = (counts.get(info.testId) ?? 0) + 1;
  counts.set(info.testId, n);
  const shot = shotPath(`${String(n).padStart(2, '0')} ${action}`);
  const note: StepNote = { n, action, expected, shot };
  info.annotations.push({ type: STEP_NOTE, description: JSON.stringify(note) });
  // Which page the report shows when the step fails without its own picture, such as when the test runs out of time
  const where: StepPageNote = { n, place: placeOfPage(page) };
  info.annotations.push({ type: STEP_PAGE_NOTE, description: JSON.stringify(where) });
  await test.step(stepTitle(n, action), async () => {
    let taken = false;
    try {
      await pictureOnceLoaded(page, body, async () => {
        taken = await takeShot(page, shot);
      });
    } finally {
      if (taken)
        await info.attach(stepTitle(n, action), {
          path: shotFile(OUT_DIR, shot),
          contentType: 'image/png',
        });
    }
  });
}
