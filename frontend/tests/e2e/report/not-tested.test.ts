import { describe, expect, it } from 'vitest';
import { NOT_TESTED } from '../../../e2e/report/not-tested';

/** The report lists what was not tested, with why and who tests it instead (CLAUDE.md, E2E). */
describe('NOT_TESTED', () => {
  it('is never empty, as a report must list what was not tested', () => {
    expect(NOT_TESTED.length).toBeGreaterThan(0);
  });

  it('names who checks each item instead, not only that other tests do', () => {
    for (const { item, who } of NOT_TESTED) {
      expect(who.trim(), item).not.toBe('');
      expect(who, item).not.toMatch(/^covered by/i);
    }
  });

  it('gives a reason for each item', () => {
    for (const { item, reason } of NOT_TESTED) expect(reason.trim(), item).not.toBe('');
  });
});
