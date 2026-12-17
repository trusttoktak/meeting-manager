import { App, ConfigProvider } from 'antd';
import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { getThemeConfig } from './tokens';
import type { ThemeMode } from './types';
import { useIsMobile, useMediaQuery } from './useMediaQuery';
import { ThemeContext } from './useTheme';

// The theme has no token for the weight of a label.
const formConfig = { styles: { label: { fontWeight: 500 } } };

// Also read by the inline script in index.html
const STORAGE_KEY = 'theme';

function readChoice(): ThemeMode | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

function saveChoice(mode: ThemeMode) {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Storage is blocked: the choice lasts until the page is closed.
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState(readChoice);
  const deviceIsDark = useMediaQuery('(prefers-color-scheme: dark)');
  const mobile = useIsMobile();
  const mode = choice ?? (deviceIsDark ? 'dark' : 'light');

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);

  const config = useMemo(() => getThemeConfig(mode, mobile), [mode, mobile]);
  const context = useMemo(
    () => ({
      mode,
      setMode: (next: ThemeMode) => {
        saveChoice(next);
        setChoice(next);
      },
    }),
    [mode],
  );

  return (
    <ThemeContext value={context}>
      <ConfigProvider theme={config} form={formConfig}>
        <App>{children}</App>
      </ConfigProvider>
    </ThemeContext>
  );
}
