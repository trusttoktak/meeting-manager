import { afterEach, describe, expect, it, vi } from 'vitest';
import { hoursFromNow } from './time.js';

afterEach(() => vi.useRealTimers());

describe('hoursFromNow', () => {
  it('gives the same time when the clock reaches the next minute during a test', () => {
    const before = hoursFromNow(24);
    vi.useFakeTimers({ now: Date.now() + 60_000 });
    expect(hoursFromNow(24)).toBe(before);
  });
});
