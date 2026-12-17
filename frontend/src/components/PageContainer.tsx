import { theme } from 'antd';
import type { CSSProperties, ReactNode } from 'react';
import { useIsMobile } from '../theme/useMediaQuery';

/** Centers the content at 1120px (SPEC 4.8), with room on the sides of small screens. */
export function PageContainer({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  const { token } = theme.useToken();
  const side = useIsMobile() ? token.padding : token.paddingLG;
  return (
    <div style={{ boxSizing: 'border-box', width: '100%', maxWidth: 1120 + side * 2, margin: '0 auto', padding: `${token.paddingLG}px ${side}px`, ...style }}>
      {children}
    </div>
  );
}
