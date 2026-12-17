import { Card, Flex, theme, Typography } from 'antd';
import type { ReactNode } from 'react';

interface StateCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  danger?: boolean;
  role?: string;
}

/** Takes the place of a whole page that has nothing to show, so its title is the title of the page. */
export function StateCard({ icon, title, description, action, danger, role }: StateCardProps) {
  const { token } = theme.useToken();
  return (
    <Card role={role}>
      <Flex vertical align="center" style={{ padding: `${token.paddingLG}px 0`, textAlign: 'center' }}>
        <span aria-hidden="true" style={{ fontSize: 34, lineHeight: 1, color: danger ? token.colorErrorText : token.colorTextSecondary }}>
          {icon}
        </span>
        <Typography.Title level={5} aria-level={1} style={{ margin: `${token.margin}px 0 ${token.marginXXS}px` }}>
          {title}
        </Typography.Title>
        <Typography.Text type="secondary">{description}</Typography.Text>
        {action && <div style={{ marginTop: token.margin }}>{action}</div>}
      </Flex>
    </Card>
  );
}
