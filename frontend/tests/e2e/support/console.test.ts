import { EventEmitter } from 'node:events';
import type { Page } from '@playwright/test';
import { describe, expect, it } from 'vitest';
import { watchErrors } from '../../../e2e/support/console';

/** What Playwright gives for a message in the console */
const message = (type: string, text: string, url = 'http://localhost:8080/api/auth/me') => ({
  type: () => type,
  text: () => text,
  location: () => ({ url, lineNumber: 0, columnNumber: 0 }),
});

function watch() {
  const page = new EventEmitter();
  // Only `on` of the page is used, which an EventEmitter has.
  const take = watchErrors(page as unknown as Page);
  return { page, take };
}

describe('watchErrors', () => {
  it('gives the errors in the console, with where they came from, and the errors that the page threw', () => {
    const { page, take } = watch();
    page.emit('console', message('error', 'Failed to load resource: the server responded with a status of 401 (Unauthorized)'));
    page.emit('pageerror', new TypeError("Cannot read properties of null (reading 'id')"));
    expect(take()).toEqual([
      'Failed to load resource: the server responded with a status of 401 (Unauthorized) (at http://localhost:8080/api/auth/me)',
      "Thrown: TypeError: Cannot read properties of null (reading 'id')",
    ]);
  });

  it('leaves out warnings, logs and other messages', () => {
    const { page, take } = watch();
    for (const type of ['warning', 'log', 'info', 'debug']) page.emit('console', message(type, `A ${type}`));
    expect(take()).toEqual([]);
  });

  it('gives each error once, so that each size has only its own', () => {
    const { page, take } = watch();
    page.emit('console', message('error', 'First'));
    expect(take()).toHaveLength(1);
    page.emit('console', message('error', 'Second'));
    expect(take()).toEqual(['Second (at http://localhost:8080/api/auth/me)']);
    expect(take()).toEqual([]);
  });

  it('gives a console.assert that failed, which the console shows as an error', () => {
    const { page, take } = watch();
    page.emit('console', message('assert', 'Known assert', ''));
    expect(take()).toEqual(['Assertion failed: Known assert']);
  });

  it('gives an error that repeats once, with how many times it came, so that a cell of the report stays short', () => {
    const { page, take } = watch();
    for (let i = 0; i < 300; i += 1) page.emit('console', message('error', 'Again', ''));
    page.emit('console', message('error', 'Once', ''));
    expect(take()).toEqual(['300 times: Again', 'Once']);
  });

  it('keeps the first line of a long message, and no place when there is none', () => {
    const { page, take } = watch();
    page.emit('console', message('error', 'Uncaught Error: boom\n    at render (app.js:1:2)', ''));
    expect(take()).toEqual(['Uncaught Error: boom']);
  });
});
