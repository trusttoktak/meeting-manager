import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Logo } from '../../src/components/Logo';
import { ThemeProvider } from '../../src/theme/ThemeProvider';
import { stubDevice } from '../system-theme';

// Expected colors are read from docs/design and docs/design/dark
it.each([
  [false, '#1D5BBF'],
  [true, '#2F6FD6'],
])('matches the design (dark: %s)', (dark, color) => {
  stubDevice({ dark });
  const { container } = render(<Logo />, { wrapper: ThemeProvider });
  expect(container.querySelector('svg > rect')).toHaveAttribute('fill', expect.stringMatching(new RegExp(color, 'i')));
});
