import { describe, expect, it } from 'vitest';
import { cleanupNote, consoleCell, layoutOutcome } from '../../../e2e/support/notes';

describe('cleanupNote', () => {
  it('says "1 meeting" and "1 account" for one of each', () => {
    expect(cleanupNote(1, 1)).toBe(
      'Deleted 1 meeting of e2e- candidates and disabled 1 e2e- account. Accounts and candidates cannot be deleted through the API.',
    );
  });

  it('uses the plural for none and for more than one', () => {
    expect(cleanupNote(0, 3)).toBe(
      'Deleted 0 meetings of e2e- candidates and disabled 3 e2e- accounts. Accounts and candidates cannot be deleted through the API.',
    );
  });
});

describe('layoutOutcome', () => {
  it('passes a page that stays inside the window with every text at 4.5:1 or more', () => {
    expect(layoutOutcome({ overflow: 0, checked: 40, low: [] })).toBe('Passed');
  });

  it('fails a page that scrolls sideways', () => {
    expect(layoutOutcome({ overflow: 12, checked: 40, low: [] })).toBe('Failed');
  });

  it('fails a page with a text below 4.5:1', () => {
    expect(layoutOutcome({ overflow: 0, checked: 40, low: ['"Ended" 3.9:1, #8c8c8c on #f0f0f0'] })).toBe('Failed');
  });

  it('fails a page where no text could be measured, as the test does', () => {
    expect(layoutOutcome({ overflow: 0, checked: 0, low: [] })).toBe('Failed');
  });

  it('fails a size with an error in the console or one that the page threw', () => {
    expect(layoutOutcome({ overflow: 0, checked: 40, low: [], consoleErrors: ['Thrown: TypeError: x is undefined'] })).toBe('Failed');
  });

  it('passes a size with no error in the console', () => {
    expect(layoutOutcome({ overflow: 0, checked: 40, low: [], consoleErrors: [] })).toBe('Passed');
  });

  it('fails a size where the page did not open, whatever was measured before it stopped', () => {
    expect(layoutOutcome({ overflow: 0, checked: 40, low: [], error: 'The heading "Team" did not come' })).toBe('Failed');
  });
});

describe('consoleCell', () => {
  it('says None for a size with no error in the console, so that it reads apart from a size that did not run', () => {
    expect(consoleCell([])).toBe('None');
  });

  it('gives each error on its own line', () => {
    expect(consoleCell(['Thrown: Error: a', 'Failed to load resource'])).toBe('Thrown: Error: a\nFailed to load resource');
  });
});
