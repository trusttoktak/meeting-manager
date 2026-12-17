import { Flex, theme } from 'antd';
import type { ReactNode } from 'react';
import { ThemeToggle } from './ThemeToggle';

/** A page without the header, with the theme switch in the top right corner instead (SPEC 4). */
export function StandalonePage({ children }: { children: ReactNode }) {
  const { token } = theme.useToken();
  return (
    <Flex component="main" vertical style={{ padding: token.padding }}>
      <div style={{ alignSelf: 'flex-end' }}>
        <ThemeToggle />
      </div>
      {children}
    </Flex>
  );
}
