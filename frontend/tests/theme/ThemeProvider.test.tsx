import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { theme } from 'antd';
import { describe, expect, it, vi } from 'vitest';
import { ThemeToggle } from '../../src/components/ThemeToggle';
import { ThemeProvider } from '../../src/theme/ThemeProvider';
import { stubDevice } from '../system-theme';

function Canvas() {
  const { token } = theme.useToken();
  return <output aria-label="canvas">{`${token.colorBgLayout.toLowerCase()} ${token.controlHeight}`}</output>;
}

const renderApp = () =>
  render(
    <ThemeProvider>
      <ThemeToggle />
      <Canvas />
    </ThemeProvider>,
  );

describe('theme switch (SPEC 4, every page)', () => {
  it('switches the whole theme and remembers the choice', async () => {
    stubDevice();
    const { unmount } = renderApp();
    expect(screen.getByLabelText('canvas')).toHaveTextContent('#f5f7fa');

    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(screen.getByLabelText('canvas')).toHaveTextContent('#0f141b');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');

    unmount();
    renderApp();
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });

  it('can be switched with the keyboard', async () => {
    stubDevice({ dark: true });
    renderApp();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('follows the device until the user makes a choice', async () => {
    const device = stubDevice();
    renderApp();
    device.set({ dark: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('theme')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    device.set({ dark: false });
    device.set({ dark: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('still switches when the browser blocks storage', async () => {
    stubDevice();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    renderApp();
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('uses the mobile sizes below 768px', () => {
    const device = stubDevice({ mobile: true });
    renderApp();
    expect(screen.getByLabelText('canvas')).toHaveTextContent('44');
    device.set({ mobile: false });
    expect(screen.getByLabelText('canvas')).toHaveTextContent('38');
  });
});
