import { act } from '@testing-library/react';
import { vi } from 'vitest';

/** Whether every min-width and max-width of a media query holds at this width, as in a browser */
function fits(query: string, width: number) {
  const limits = [...query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)];
  return limits.length > 0 && limits.every(([, side, px]) => (side === 'min' ? width >= Number(px) : width <= Number(px)));
}

/**
 * jsdom has no matchMedia. Controls the device theme and width seen by the app: `mobile` for below 768px, or `width` in
 * pixels, which every query that has a width is measured against.
 */
export function stubDevice({ dark = false, mobile = false, width }: { dark?: boolean; mobile?: boolean; width?: number } = {}) {
  const state = { dark, mobile, width };
  const listeners = new Set<() => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    get matches() {
      if (query.includes('prefers-color-scheme: dark')) return state.dark;
      if (state.width !== undefined) return fits(query, state.width);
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
