import type { Browser, Page } from '@playwright/test';
import { watchErrors } from './console.ts';
import { measureContrast, overflowOf } from './contrast.ts';
import { loadingOnPage, pictureOnceLoaded, waitForLoaded } from './loading.ts';

/**
 * Pages with faults that are known, so that the checks of E2E-4 show that they find them before they measure the app.
 * A check that missed them would pass every page, whatever it looks like.
 */

const STYLE = 'body { margin: 0; background: #fff; color: #000; font: 16px sans-serif } p, div { margin: 8px }';

/** Texts that are too light, which must be found, and texts that must not be */
const CONTRAST = `
  <p style="color: #999">Too light</p>
  <p style="color: #595959">Dark enough</p>
  <p style="opacity: 0.35">Faded</p>
  <div style="background: #1f1f1f; padding: 8px"><span style="color: #595959">Gray on dark</span></div>
  <div style="display: flex; gap: 8px">
    <span style="color: #aaa">Beside a disabled button</span>
    <button disabled style="color: #ccc">Disabled button</button>
  </div>
  <div><span><input disabled style="width: 4px"></span><span style="color: #bbb">Value of a disabled field</span></div>
  <style>.light::placeholder { color: #c0c0c0 }</style>
  <input class="light" placeholder="Light placeholder">
`;
const LOW = ['Beside a disabled button', 'Faded', 'Gray on dark', 'Light placeholder', 'Too light'];

/** A page wider than the window, and a box that scrolls sideways in a page that does not */
const WIDE_PAGE = '<div style="width: 600px">Wider than the window</div>';
const WIDE_BOX = '<div style="width: 300px; overflow-x: auto"><div style="width: 600px">Wider than its box</div></div>';

/** A page that writes an error in the console, fails a console.assert, and throws */
const ERRORS =
  "<script>console.error('Known error'); console.assert(false, 'Known assert')</script><script>throw new Error('Known throw')</script>";

/** A site that only the test answers, for a request that the server refuses, as /auth/me did before SPEC 8 changed */
const REFUSING = 'http://self-check.test';

/** Pages that never finish loading, which the wait before a picture must not take as loaded (SPEC 10) */
const LOADING: [string, string][] = [
  ['<div aria-busy="true" aria-label="Loading" role="region">Loading</div>', 'a part marked busy'],
  ['<div class="ant-spin ant-spin-spinning"><span class="ant-spin-dot">Turning</span></div>', 'a spinner'],
  ['<div class="ant-skeleton ant-skeleton-active"><div class="ant-skeleton-section">Gray bars</div></div>', 'a skeleton'],
  ['<span class="anticon anticon-loading anticon-spin" role="img">Turning</span>', 'a turning icon'],
  // On its way in or out of a button, half there, which can be seen
  [
    '<button>Login <span class="ant-btn-loading-icon" style="display: inline-block; width: 14px; opacity: 0.5; transform: scale(0.5)"><span class="anticon anticon-loading anticon-spin" role="img">Turning</span></span></button>',
    'a turning icon',
  ],
  // A spinner around what has no height yet: its box has no size, but its dot can be seen
  [
    '<div class="ant-spin ant-spin-spinning" aria-busy="true" style="position: relative; height: 0"><span class="ant-spin-dot" style="position: absolute; display: block; width: 20px; height: 20px; background: #000"></span></div>',
    'a spinner',
  ],
];

/**
 * A page that has loaded, with a spinner that is hidden and a part that is no longer busy. Also with icons that turn
 * where nobody can see them: as antd leaves the one of a button whose answer came at once, shrunk away, and one that is
 * see-through, one without a size and one that is hidden.
 */
const LOADED = `<p>Loaded</p><div class="ant-spin ant-spin-spinning" style="display: none">Hidden</div><div aria-busy="false">Done</div>
  <button>Login <span class="ant-btn-loading-icon" style="display: inline-block; width: 0px; opacity: 0; transform: scale(0)"><span class="anticon anticon-loading anticon-spin" role="img" aria-label="loading"><svg width="1em" height="1em"></svg></span></span></button>
  <span style="opacity: 0"><span class="anticon anticon-spin">See-through</span></span>
  <span class="anticon anticon-spin" style="display: inline-block; width: 0; height: 0; overflow: hidden">No size</span>
  <span class="anticon anticon-spin" style="visibility: hidden">Hidden</span>`;

/** A site that only the test answers: one of its requests gets no answer, and one gets it a moment later */
const LOADING_SITE = 'http://self-check-loading.test';

/** A page that waits for a request that gets no answer */
const SILENT = "<p>Waiting</p><script>fetch('/never')</script>";

/**
 * A search as the app does it (SPEC 4.2): it starts a moment after the step has ended, turns an icon and shows its
 * results when its answer comes.
 */
const SEARCH = `<button>Search</button><p id="result"></p><script>
document.querySelector('button').addEventListener('click', () => setTimeout(() => {
  const icon = document.createElement('span');
  icon.className = 'anticon anticon-loading anticon-spin';
  icon.textContent = 'Searching';
  document.body.append(icon);
  fetch('/late').then(() => {
    icon.remove();
    document.querySelector('#result').textContent = 'Results';
  });
}, 300));
</script>`;

/** Short, so that the checks are quick, and long enough for a page to be quiet */
const QUICK = 1500;

const html = (body: string) => `<!doctype html><html><head><style>${STYLE}</style></head><body>${body}</body></html>`;

/** What the checks missed, or nothing when they found every fault and nothing else */
export async function missedFaults(page: Page): Promise<string[]> {
  const missed: string[] = [];
  const takeErrors = watchErrors(page);
  await page.setViewportSize({ width: 360, height: 800 });

  await page.setContent(html(CONTRAST));
  const contrast = await page.evaluate(measureContrast, 4.5);
  const low = contrast.low.map((item) => item.text).sort();
  if (JSON.stringify(low) !== JSON.stringify(LOW)) missed.push(`texts below 4.5:1 should be ${LOW.join(', ')}, not ${low.join(', ') || 'none'}`);
  if (contrast.checked < LOW.length + 1) missed.push(`${contrast.checked} texts measured, fewer than the ${LOW.length + 1} that can be`);
  const overflow = await page.evaluate(overflowOf);
  if (overflow !== 0) missed.push(`a page that fits should not reach past the right edge, not by ${overflow}px`);

  await page.setContent(html(WIDE_PAGE));
  if ((await page.evaluate(overflowOf)) <= 0) missed.push('a page wider than the window was not found');

  await page.setContent(html(WIDE_BOX));
  if ((await page.evaluate(overflowOf)) <= 0) missed.push('a box that scrolls sideways was not found');

  const quiet = takeErrors();
  if (quiet.length > 0) missed.push(`the pages so far have no error in the console, not ${quiet.join('; ')}`);
  await page.setContent(html(ERRORS));
  // The events of the page reach the test after a round trip.
  await page.evaluate(() => new Promise((done) => setTimeout(done, 50)));
  const errors = takeErrors();
  if (!errors.some((error) => error.startsWith('Known error'))) missed.push('an error in the console was not found');
  if (!errors.includes('Thrown: Error: Known throw')) missed.push('an error that the page threw was not found');
  if (!errors.includes('Assertion failed: Known assert')) missed.push('a console.assert that failed was not found');

  await page.route(`${REFUSING}/**`, (route) =>
    route.request().url().endsWith('/refused')
      ? route.fulfill({ status: 401, contentType: 'application/json', body: '{}' })
      : route.fulfill({ contentType: 'text/html', body: html("<script>fetch('/refused')</script>") }),
  );
  await page.goto(`${REFUSING}/`);
  await page.waitForLoadState('networkidle');
  const refused = takeErrors();
  await page.unroute(`${REFUSING}/**`);
  if (!refused.some((error) => error.startsWith('Failed to load resource') && error.includes('401') && error.includes('/refused'))) {
    missed.push(`a request that the server refused with 401 was not found${refused.length > 0 ? `, only ${refused.join('; ')}` : ''}`);
  }

  return missed;
}

/**
 * What the wait before each picture missed, or nothing when it found every page that is still loading and passed the
 * pages that have loaded (SPEC 10). It goes the way of each step and each size: the step, the wait, then the picture.
 */
export async function missedLoading(browser: Browser): Promise<string[]> {
  const missed: string[] = [];

  /** Does a step, then takes its pictures once the page has loaded: what each showed, and how the step ended */
  const pictured = async (page: Page, body: () => Promise<unknown>, timeout = QUICK) => {
    const pictures: { text: string; loading: string[] }[] = [];
    const shoot = async () => {
      pictures.push({ text: await page.locator('body').innerText(), loading: await page.evaluate(loadingOnPage) });
    };
    const ended = await pictureOnceLoaded(
      page,
      async () => {
        await body();
      },
      shoot,
      { timeout },
    ).then(
      () => 'Loaded',
      (error: unknown) => (error instanceof Error ? error.message : String(error)),
    );
    return { ended, pictures };
  };

  /** A page of the site that only the test answers */
  const open = async () => {
    const page = await browser.newPage();
    await page.route(`${LOADING_SITE}/**`, async (route) => {
      const url = route.request().url();
      // No answer, ever
      if (url.endsWith('/never')) return;
      if (url.endsWith('/late')) {
        await new Promise((done) => setTimeout(done, 300));
        await route.fulfill({ json: { found: 1 } });
        return;
      }
      await route.fulfill({ contentType: 'text/html', body: html(url.endsWith('/search') ? SEARCH : SILENT) });
    });
    return page;
  };

  const page = await open();
  try {
    for (const [body, what] of LOADING) {
      const { ended, pictures } = await pictured(page, () => page.setContent(html(body)));
      if (!ended.startsWith('The page was still loading') || !ended.includes(what)) missed.push(`a page with ${what} that never stops was taken as loaded: ${ended}`);
      else if (pictures.length === 0) missed.push(`a page with ${what} that never stops got no picture`);
    }

    const loaded = await pictured(page, () => page.setContent(html(LOADED)));
    if (loaded.ended !== 'Loaded' || loaded.pictures.length !== 1) missed.push(`a page that has loaded should get one picture, not ${loaded.pictures.length}: ${loaded.ended}`);

    await page.goto(`${LOADING_SITE}/search`);
    await waitForLoaded(page);
    const search = await pictured(page, () => page.getByRole('button', { name: 'Search' }).click(), 3 * QUICK);
    const last = search.pictures.at(-1);
    if (search.ended !== 'Loaded' || !last?.text.includes('Results') || last.loading.length > 0)
      missed.push(`a search that starts a moment after the step was pictured before its results came: ${search.ended}, ${JSON.stringify(last)}`);
  } finally {
    await page.close();
  }

  // On a page of its own, whose requests nothing watched before: a step counts the requests that it starts itself
  const fresh = await open();
  try {
    const silent = await pictured(fresh, () => fresh.goto(`${LOADING_SITE}/silent`));
    if (!silent.ended.includes('a request to /never')) missed.push(`a request with no answer was taken as loaded: ${silent.ended}`);
  } finally {
    await fresh.close();
  }

  return missed;
}
