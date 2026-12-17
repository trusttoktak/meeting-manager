import { CalendarOutlined, EnvironmentOutlined, TeamOutlined, VideoCameraOutlined } from '@ant-design/icons';
import { Card, Flex, theme, Typography } from 'antd';
import type { ReactNode } from 'react';
import type { Meeting } from '../../api/types';
import { LinkButton } from '../../components/LinkButton';
import { formatPeriod } from '../../lib/dates';
import { useIsMobile } from '../../theme/useMediaQuery';
import { candidateHeading } from '../candidates/labels';
import { typeLabels } from './labels';
import { StatusTag } from './StatusTag';

function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Flex gap={8}>
      {icon}
      <span style={{ minWidth: 0 }}>{children}</span>
    </Flex>
  );
}

export function MeetingCard({ meeting }: { meeting: Meeting }) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const { title, startAt, endAt, status, type, candidate, interviewers } = meeting;
  const heading = candidateHeading(candidate);
  const tag = <StatusTag status={status} />;

  return (
    <Card styles={{ body: { padding: isMobile ? token.padding : 20 } }}>
      <Flex vertical={isMobile} align={isMobile ? 'stretch' : 'center'} gap={isMobile ? 14 : 18}>
        <Flex vertical gap={5} style={{ flex: 1, minWidth: 0, color: token.colorTextSecondary, overflowWrap: 'anywhere' }}>
          <Flex justify="space-between" align="start" gap="small">
            <Typography.Title level={2} style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>
              {heading}
            </Typography.Title>
            {isMobile && tag}
          </Flex>
          {/* Tells the round, and why a search found this meeting */}
          {title !== heading && <div style={{ color: token.colorText, fontWeight: 500 }}>{title}</div>}
          <Detail icon={<CalendarOutlined aria-hidden />}>{formatPeriod(startAt, endAt)}</Detail>
          <Flex vertical={isMobile} wrap={!isMobile} gap={isMobile ? 5 : '5px 22px'}>
            <Detail icon={type === 'ONSITE' ? <EnvironmentOutlined aria-hidden /> : <VideoCameraOutlined aria-hidden />}>{typeLabels[type]}</Detail>
            <Detail icon={<TeamOutlined aria-hidden />}>
              {interviewers.length > 0 ? `Interviewers: ${interviewers.map(({ name }) => name).join(', ')}` : 'No interviewer yet'}
            </Detail>
          </Flex>
        </Flex>
        {!isMobile && tag}
        <LinkButton to={`/candidates/${candidate.id}`} block={isMobile} aria-label={`View Details: ${heading}`}>
          View Details
        </LinkButton>
      </Flex>
    </Card>
  );
}
