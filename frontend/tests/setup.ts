import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

/** 10:00 in Bangkok. Only the clock is fixed: timers keep running. */
const freezeClock = () => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T03:00:00Z') });
// Now as well, because modules read the clock while they load.
freezeClock();
beforeEach(freezeClock);

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

// Every browser has this, jsdom does not. There is no layout in jsdom, so nothing is ever reported.
class InertResizeObserver implements ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = InertResizeObserver;
