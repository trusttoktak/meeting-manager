import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeToggle } from '../../src/components/ThemeToggle';
import { ThemeProvider } from '../../src/theme/ThemeProvider';
import { palettes } from '../../src/theme/tokens';
import { stubDevice } from '../system-theme';

const html = readFileSync('index.html', 'utf8');
const page = new DOMParser().parseFromString(html, 'text/html');

/** Runs the real inline script of index.html, the one that prevents the flash. */
function boot() {
  const script = page.querySelector('head script:not([src])')?.textContent;
  if (!script) throw new Error('index.html has no inline theme script');
  // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call
  new Function(script)();
  return document.documentElement.dataset.theme;
}

describe('theme before React starts (SPEC 4, every page)', () => {
  beforeEach(() => void stubDevice());

  it('follows a light device on the first visit', () => {
    expect(boot()).toBe('light');
  });

  it('follows a dark device on the first visit', () => {
    stubDevice({ dark: true });
    expect(boot()).toBe('dark');
  });

  it('prefers the remembered choice over the device', () => {
    stubDevice({ dark: true });
    localStorage.setItem('theme', 'light');
    expect(boot()).toBe('light');
  });

  it('finds the choice that the theme switch saved', async () => {
    render(createElement(ThemeToggle), { wrapper: ThemeProvider });
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    delete document.documentElement.dataset.theme;
    expect(boot()).toBe('dark');
  });

  it('ignores a stored value that is not a theme', () => {
    localStorage.setItem('theme', 'purple');
    expect(boot()).toBe('light');
  });

  it('still works when the browser blocks storage', () => {
    stubDevice({ dark: true });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(boot()).toBe('dark');
  });

  it('runs before the app script and paints the same canvas color as the theme', () => {
    const scripts = [...page.querySelectorAll('script')];
    expect(scripts[0]?.hasAttribute('src')).toBe(false);
    const css = page.querySelector('head style')?.textContent?.toLowerCase() ?? '';
    expect(css).toMatch(new RegExp(`data-theme='light'\\][^}]*background:\\s*${palettes.light.canvas}`, 'i'));
    expect(css).toMatch(new RegExp(`data-theme='dark'\\][^}]*background:\\s*${palettes.dark.canvas}`, 'i'));
  });
});
