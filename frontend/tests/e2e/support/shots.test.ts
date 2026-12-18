import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { failureShot, placeOfPage, readShot, shotFile, stepPicture } from '../../../e2e/support/shots';
import { png } from '../report/png';

describe('shots', () => {
  let dir = '';
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it('reads a picture from where a step writes it, so that the report shows it in its row (SPEC 10)', () => {
    dir = mkdtempSync(path.join(tmpdir(), 'e2e-shots-'));
    const shot = 'shots/desktop/E2E-2/01-open-schedule-meeting.png';
    const file = shotFile(dir, shot);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from('a picture'));
    expect(readShot(dir, shot)?.toString()).toBe('a picture');
  });

  it('gives no picture for a row without one, or whose picture the test could not take', () => {
    dir = mkdtempSync(path.join(tmpdir(), 'e2e-shots-'));
    expect(readShot(dir, '')).toBeUndefined();
    expect(readShot(dir, 'shots/desktop/E2E-2/02-after-the-page-closed.png')).toBeUndefined();
  });
});

describe('the picture of a step that failed without its own, such as when its test ran out of time (SPEC 10)', () => {
  let dir = '';
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  const wide = png(1280, 800);
  const narrow = png(360, 800);
  const shot = 'shots/desktop/E2E-2/03-press-book-meeting.png';

  /** A run whose test failed: the pictures that Playwright took of its two pages, beside what else it attached */
  function failedRun() {
    dir = mkdtempSync(path.join(tmpdir(), 'e2e-shots-'));
    const artifacts = path.join(dir, 'artifacts', 'new-meeting-E2E-2');
    mkdirSync(artifacts, { recursive: true });
    writeFileSync(path.join(artifacts, 'test-failed-1.png'), wide);
    writeFileSync(path.join(artifacts, 'test-failed-2.png'), narrow);
    return [
      { name: '2. Fill in the form', path: path.join(dir, 'shots/desktop/E2E-2/02-fill-in-the-form.png') },
      { name: 'trace', path: path.join(artifacts, 'trace.zip') },
      { name: 'screenshot', path: path.join(artifacts, 'test-failed-2.png') },
      { name: 'screenshot', path: path.join(artifacts, 'test-failed-1.png') },
      { name: 'error-context', path: path.join(artifacts, 'error-context.md') },
    ];
  }

  it('shows the picture that Playwright took of the page of the step as its test failed', () => {
    const attachments = failedRun();
    expect(failureShot(attachments, 0)).toBe(path.join(dir, 'artifacts', 'new-meeting-E2E-2', 'test-failed-1.png'));
    expect(stepPicture(dir, shot, true, attachments, 1)?.equals(narrow)).toBe(true);
    expect(stepPicture(dir, shot, true, attachments, 0)?.equals(wide)).toBe(true);
  });

  it('keeps the own picture of a step that has a whole one, also when it failed', () => {
    const attachments = failedRun();
    const own = png(1280, 900);
    mkdirSync(path.dirname(shotFile(dir, shot)), { recursive: true });
    writeFileSync(shotFile(dir, shot), own);
    expect(stepPicture(dir, shot, true, attachments, 0)?.equals(own)).toBe(true);
  });

  it('shows the picture of the failure in place of an own picture that is cut off', () => {
    const attachments = failedRun();
    mkdirSync(path.dirname(shotFile(dir, shot)), { recursive: true });
    writeFileSync(shotFile(dir, shot), wide.subarray(0, wide.length - 6));
    expect(stepPicture(dir, shot, true, attachments, 1)?.equals(narrow)).toBe(true);
  });

  it('takes no picture of the failure for a step that passed, nor of a page that Playwright took none of', () => {
    const attachments = failedRun();
    expect(stepPicture(dir, shot, false, attachments, 0)).toBeUndefined();
    expect(stepPicture(dir, shot, true, attachments, 2)).toBeUndefined();
    expect(stepPicture(dir, shot, true, attachments, -1)).toBeUndefined();
    expect(stepPicture(dir, shot, true, attachments, undefined)).toBeUndefined();
    expect(stepPicture(dir, shot, true, [], 0)).toBeUndefined();
  });
});

interface FakePage {
  context: () => { browser: () => FakeBrowser };
}

interface FakeBrowser {
  contexts: () => { pages: () => FakePage[] }[];
}

describe('placeOfPage', () => {
  /** Pages of a browser, in contexts, as Playwright opens them */
  function browserOf(...contexts: number[]) {
    const all: FakePage[][] = [];
    const browser: FakeBrowser = { contexts: () => all.map((pages) => ({ pages: () => pages })) };
    for (const count of contexts) {
      const pages = Array.from({ length: count }, () => ({ context: () => ({ browser: () => browser }) }));
      all.push(pages);
    }
    return all.flat();
  }

  it('counts the open pages of every context of the browser, the contexts and their pages in the order that they opened', () => {
    const [first, second, third] = browserOf(1, 2);
    expect([first, second, third].map((page) => (page ? placeOfPage(page) : null))).toEqual([0, 1, 2]);
  });

  it('meets the Playwright that it was read from, which names and orders its pictures of a failed test this way', () => {
    const read = (file: string) => readFileSync(path.resolve('node_modules', file), 'utf8');
    // Read placeOfPage and failureShot again, and this test, before Playwright is upgraded.
    expect((JSON.parse(read('@playwright/test/package.json')) as { version: string }).version).toBe('1.66.1');
    const recorder = read('playwright/lib/index.js');
    expect(recorder).toContain('_allPages().map((page) => this._snapshotPage(page, false))');
    expect(recorder).toContain('`test-${testFailed ? "failed" : "finished"}-${index}${this._extension}`');
    expect(read('playwright-core/lib/coreBundle.js')).toContain('return this._allContexts().flatMap((context) => context.pages());');
  });

  it('gives no place to a page that is not in a browser that the test opened', () => {
    expect(placeOfPage({ context: () => ({ browser: () => null }) })).toBe(-1);
  });
});
