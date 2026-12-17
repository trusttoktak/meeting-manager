import { act } from '@testing-library/react';
import { vi } from 'vitest';

/** jsdom has no matchMedia. Controls the device theme and width seen by the app. */
export function stubDevice({ dark = false, mobile = false } = {}) {
  const state = { dark, mobile };
  const listeners = new Set<() => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    get matches() {
      if (query.includes('prefers-color-scheme: dark')) return state.dark;
      if (query.includes('max-width: 767.98px')) return state.mobile;
      return false;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    addListener: (listener: () => void) => listeners.add(listener),
    removeListener: (listener: () => void) => listeners.delete(listener),
  }));
  return {
    set(next: Partial<typeof state>) {
      act(() => {
        Object.assign(state, next);
        listeners.forEach((listener) => listener());
      });
    },
  };
}
