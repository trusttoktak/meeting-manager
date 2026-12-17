import { Card, Flex, theme, Typography } from 'antd';
import type { ReactNode } from 'react';

interface StateCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  danger?: boolean;
  role?: string;
  /** 1 when it takes the place of a whole page, so that its title is the title of the page. 2 inside a page. */
  level?: 1 | 2;
}

/** Takes the place of something that has nothing to show. */
export function StateCard({ icon, title, description, action, danger, role, level = 1 }: StateCardProps) {
  const { token } = theme.useToken();
  return (
    <Card role={role}>
      <Flex vertical align="center" style={{ padding: `${token.paddingLG}px 0`, textAlign: 'center' }}>
        <span aria-hidden="true" style={{ fontSize: 34, lineHeight: 1, color: danger ? token.colorErrorText : token.colorTextSecondary }}>
          {icon}
        </span>
        <Typography.Title level={5} aria-level={level} style={{ margin: `${token.margin}px 0 ${token.marginXXS}px` }}>
          {title}
        </Typography.Title>
        <Typography.Text type="secondary">{description}</Typography.Text>
        {action && <div style={{ marginTop: token.margin }}>{action}</div>}
      </Flex>
    </Card>
  );
}
