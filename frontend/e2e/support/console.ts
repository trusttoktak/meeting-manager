import type { Page } from '@playwright/test';

const firstLine = (text: string) => (text.split('\n')[0] ?? '').trim();

/**
 * Collects the errors that a page writes in the console, such as a request that failed, a console.assert that failed
 * and the errors that it throws. Returns a function that gives the errors since it was last called, so that each size
 * of E2E-4 has only its own. An error that repeats is given once, with how many times it came.
 */
export function watchErrors(page: Page) {
  const errors = new Map<string, number>();
  const add = (error: string) => errors.set(error, (errors.get(error) ?? 0) + 1);
  page.on('console', (message) => {
    const type = message.type();
    if (type !== 'error' && type !== 'assert') return;
    const text = type === 'assert' ? `Assertion failed: ${firstLine(message.text())}` : firstLine(message.text());
    const { url } = message.location();
    add(url ? `${text} (at ${url})` : text);
  });
  page.on('pageerror', (error) => add(`Thrown: ${firstLine(`${error.name}: ${error.message}`)}`));
  return () => {
    const taken = [...errors].map(([error, times]) => (times > 1 ? `${times} times: ${error}` : error));
    errors.clear();
    return taken;
  };
}
