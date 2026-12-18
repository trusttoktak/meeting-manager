import { CalendarOutlined, TeamOutlined } from '@ant-design/icons';
import { Card, Flex, theme, Typography } from 'antd';
import type { Meeting } from '../../api/types';
import { LinkButton } from '../../components/LinkButton';
import { formatPeriod } from '../../lib/dates';
import { useIsMobile } from '../../theme/useMediaQuery';
import { candidateHeading } from '../candidates/labels';
import { Detail, TypeDetail } from './Detail';
import { tellApart } from './labels';
import { PillTag, StatusTag } from './StatusTag';

interface MeetingCardProps {
  meeting: Meeting;
  /** Looks different from the ones that are still to come */
  isHistory?: boolean;
}

export function MeetingCard({ meeting, isHistory = false }: MeetingCardProps) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const { title, startAt, endAt, status, type, candidate, interviewers } = meeting;
  const heading = candidateHeading(candidate);
  const tags = (
    <Flex vertical={isMobile} align="end" gap={6} style={{ flex: 'none' }}>
      {isHistory && status !== 'CANCELLED' && <PillTag>Ended</PillTag>}
      <StatusTag status={status} />
    </Flex>
  );

  return (
    <Card style={isHistory ? { background: token.colorFillAlter } : undefined} styles={{ body: { padding: isMobile ? token.padding : 20 } }}>
      <Flex vertical={isMobile} align={isMobile ? 'stretch' : 'center'} gap={isMobile ? 14 : 18}>
        <Flex vertical gap={5} style={{ flex: 1, minWidth: 0, color: token.colorTextSecondary, overflowWrap: 'anywhere' }}>
          <Flex justify="space-between" align="start" gap="small">
            <Typography.Title level={2} style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>
              {heading}
            </Typography.Title>
            {isMobile && tags}
          </Flex>
          {/* Tells the round, and why a search found this meeting */}
          {title !== heading && <div style={{ color: token.colorText, fontWeight: 500 }}>{title}</div>}
          <Detail icon={<CalendarOutlined aria-hidden />}>{formatPeriod(startAt, endAt)}</Detail>
          <Flex vertical={isMobile} wrap={!isMobile} gap={isMobile ? 5 : '5px 22px'}>
            <TypeDetail type={type} />
            <Detail icon={<TeamOutlined aria-hidden />}>
              {interviewers.length > 0 ? `Interviewers: ${interviewers.map(({ name }) => name).join(', ')}` : 'No interviewer yet'}
            </Detail>
          </Flex>
        </Flex>
        {!isMobile && tags}
        {/* The same candidate can have several cards. */}
        <LinkButton to={`/candidates/${candidate.id}`} block={isMobile} aria-label={`View Details: ${heading}, ${tellApart(meeting)}`}>
          View Details
        </LinkButton>
      </Flex>
    </Card>
  );
}
