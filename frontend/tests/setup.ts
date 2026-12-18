import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// A findBy or waitFor ends as soon as what it waits for is there, so this only bounds a wait for something that never
// comes. The longest waits are the first page of each file, as the code of the app runs for the first time: about 0.4 s
// alone, and 2 s and more while every core runs tests. The 1 s of Testing Library then fails a page that works. It also
// covers the 5 s before a page says that the server is waking up (SPEC 10), with room for a busy machine. Half of
// testTimeout, so that a wait that never ends still says what it missed before the test runs out of time.
configure({ asyncUtilTimeout: 10_000 });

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
