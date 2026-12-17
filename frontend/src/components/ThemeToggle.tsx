import { MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useTheme } from '../theme/useTheme';

/** An icon in the header, or an icon with text in the mobile menu. */
export function ThemeToggle({ withText = false }: { withText?: boolean }) {
  const { mode, setMode } = useTheme();
  const next = mode === 'dark' ? 'light' : 'dark';
  const icon = mode === 'dark' ? <SunOutlined aria-hidden /> : <MoonOutlined aria-hidden />;
  const toggle = () => setMode(next);

  if (withText) {
    return (
      <Button type="text" block icon={icon} onClick={toggle} style={{ justifyContent: 'flex-start', paddingInline: 0 }}>
        {next === 'dark' ? 'Dark theme' : 'Light theme'}
      </Button>
    );
  }
  return <Button type="text" aria-label={`Switch to ${next} theme`} icon={icon} onClick={toggle} />;
}
