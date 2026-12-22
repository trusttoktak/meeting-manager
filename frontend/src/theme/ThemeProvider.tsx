import { LoadingOutlined } from '@ant-design/icons';
import { App, ConfigProvider, type ConfigProviderProps } from 'antd';
import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { getThemeConfig } from './tokens';
import type { ThemeMode } from './types';
import { useIsMobile, useMediaQuery } from './useMediaQuery';
import { ThemeContext } from './useTheme';

// The theme has no token for the weight of a label.
const formConfig = { styles: { label: { fontWeight: 500 } } };

// A long dialog scrolls between its title and its buttons (SPEC 4.8). The 4px leave room for the ring around a field in focus.
// On a phone, two long buttons do not fit beside each other. antd only keeps them apart sideways, with the same 8px.
const modalConfig = {
  centered: true,
  styles: {
    body: { maxHeight: 'calc(100dvh - 200px)', overflowY: 'auto', marginInline: -4, paddingInline: 4 },
    footer: { display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', rowGap: 8 },
  },
} as const;

// The icon antd shows on a button that sends grows in and shrinks away. When the answer comes before it has grown, it
// stays behind out of sight, and a screen reader still reads the button as "loading". Given here, it goes with the wait.
const buttonConfig = { loadingIcon: <LoadingOutlined /> };

// On a phone, the button of an alert beside its text would leave the text a narrow column. Its icon, its text and its
// button go one under the other, in the middle, as in the card of a page that could not load. Only an alert with a
// button changes.
const phoneAlertConfig: ConfigProviderProps['alert'] = {
  styles: ({ props }) =>
    props.action
      ? {
          root: { flexDirection: 'column', alignItems: 'center', rowGap: 12, textAlign: 'center' },
          icon: { marginInlineEnd: 0 },
          actions: { marginInlineStart: 0 },
        }
      : {},
};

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
      <ConfigProvider
        theme={config}
        alert={mobile ? phoneAlertConfig : undefined}
        button={buttonConfig}
        form={formConfig}
        modal={modalConfig}
      >
        <App>{children}</App>
      </ConfigProvider>
    </ThemeContext>
  );
}
