import { CheckCircleFilled, ClockCircleFilled, CloseCircleFilled } from '@ant-design/icons';
import { Tag } from 'antd';
import type { Meeting } from '../../api/types';
import { statusLabels } from './labels';

const looks = {
  PENDING: { color: 'warning', icon: <ClockCircleFilled aria-hidden /> },
  CONFIRMED: { color: 'success', icon: <CheckCircleFilled aria-hidden /> },
  CANCELLED: { color: undefined, icon: <CloseCircleFilled aria-hidden /> },
} satisfies Record<Meeting['status'], object>;

export function StatusTag({ status }: { status: Meeting['status'] }) {
  return (
    <Tag variant="outlined" {...looks[status]} style={{ flex: 'none', margin: 0, padding: '2px 9px', borderRadius: 13, fontSize: 13, lineHeight: '20px' }}>
      {statusLabels[status]}
    </Tag>
  );
}
