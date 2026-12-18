import type { Page } from '@playwright/test';
import { measureContrast, overflowOf } from './contrast.ts';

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

const html = (body: string) => `<!doctype html><html><head><style>${STYLE}</style></head><body>${body}</body></html>`;

/** What the checks missed, or nothing when they found every fault and nothing else */
export async function missedFaults(page: Page): Promise<string[]> {
  const missed: string[] = [];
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

  return missed;
}
