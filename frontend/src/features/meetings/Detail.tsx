import { EnvironmentOutlined, VideoCameraOutlined } from '@ant-design/icons';
import { Flex } from 'antd';
import type { ReactNode } from 'react';
import type { Meeting } from '../../api/types';
import { typeLabels } from './labels';

/** One line about a meeting, behind an icon */
export function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Flex gap={8}>
      {icon}
      <span style={{ minWidth: 0 }}>{children}</span>
    </Flex>
  );
}

export function TypeDetail({ type }: { type: Meeting['type'] }) {
  return <Detail icon={type === 'ONSITE' ? <EnvironmentOutlined aria-hidden /> : <VideoCameraOutlined aria-hidden />}>{typeLabels[type]}</Detail>;
}
