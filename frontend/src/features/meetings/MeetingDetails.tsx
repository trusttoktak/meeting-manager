import { CalendarOutlined, DownOutlined, FileTextOutlined, TeamOutlined, UpOutlined } from '@ant-design/icons';
import { useMutationState, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Divider, Flex, theme, Typography } from 'antd';
import { WAKING_MESSAGE } from '../../api/errors';
import { useId, useState } from 'react';
import type { Feedback, MeetingWithFeedback } from '../../api/types';
import { LinkButton } from '../../components/LinkButton';
import { MailLink } from '../../components/MailLink';
import { useWaking } from '../../components/useWaking';
import { formatDay, formatPeriod } from '../../lib/dates';
import { useIsMobile } from '../../theme/useMediaQuery';
import { useAuth } from '../auth/useAuth';
import type { MeetingAction } from '../candidates/types';
import { ActivityList } from './ActivityList';
import { Detail, TypeDetail } from './Detail';
import { tellApart } from './labels';
import { calendarFileKey, useCalendarFile } from './queries';
import { StatusTag } from './StatusTag';

interface MeetingDetailsProps {
  meeting: MeetingWithFeedback;
  /** In milliseconds. What can be done depends on whether the meeting has started or ended. */
  now: number;
  onAction: (action: MeetingAction) => void;
  /** Before the calendar file is asked for: an answer that the meeting is gone takes this card away. */
  onCalendarFile: () => void;
}

/** A meeting on the Candidate Summary page, with what this user may do with it (SPEC 4.4) */
export function MeetingDetails({ meeting, now, onAction, onCalendarFile }: MeetingDetailsProps) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const { user, can } = useAuth();
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const activityId = useId();
  const { id, title, startAt, endAt, status, type, interviewers, description, feedback } = meeting;
  const client = useQueryClient();
  const calendarFile = useCalendarFile(id);
  // From the cache, not this card: the file may have been asked for on an earlier visit of the page.
  const fileWaits = useMutationState({
    filters: { mutationKey: calendarFileKey(id), status: 'pending' },
    select: (mutation) => mutation.state.failureReason,
  });
  const isFileComing = fileWaits.length > 0;
  const waking = useWaking(isFileComing, fileWaits[0] ?? null);
  const saveCalendarFile = () => {
    // Asks for the state right now: a fast second click comes before the button shows that it is busy.
    if (client.isMutating({ mutationKey: calendarFileKey(id) }) > 0) return;
    onCalendarFile();
    calendarFile.mutate();
  };

  const isActive = status !== 'CANCELLED';
  const hasStarted = Date.parse(startAt) <= now;
  const hasEnded = Date.parse(endAt) <= now;
  const isInterviewer = interviewers.some((person) => person.id === user.id);
  const mayGiveFeedback = can('feedback:create') && (isInterviewer || can('feedback:create-any'));
  // Beside the first line of a text with more of them
  const atFirstLine = { alignSelf: 'start', height: token.fontSize * token.lineHeight };
  // Tells the buttons of the cards apart for a screen reader
  const of = `${title}, ${tellApart(meeting)}`;
  const label = (text: string) => ({ 'aria-label': `${text}: ${of}`, children: text });

  return (
    <Card styles={{ body: { padding: isMobile ? token.padding : 20 } }}>
      <Flex vertical gap={5} style={{ color: token.colorTextSecondary, overflowWrap: 'anywhere' }}>
        <Flex justify="space-between" align="start" gap="small">
          {/* Right after the name of the candidate, like the cards of the dashboard: the tabs have no heading (SPEC 4.4) */}
          <Typography.Title level={2} style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>
            {title}
          </Typography.Title>
          <StatusTag status={status} />
        </Flex>
        <Detail icon={<CalendarOutlined aria-hidden />}>{formatPeriod(startAt, endAt)}</Detail>
        <TypeDetail type={type} />
        <Detail icon={<TeamOutlined aria-hidden style={atFirstLine} />}>
          {interviewers.length === 0
            ? 'No interviewer yet'
            : ['Interviewers: ', ...interviewers.map(({ id: personId, name, email }, index) => (
                <span key={personId} style={isMobile ? { display: 'block' } : undefined}>
                  {name} (<MailLink email={email} />)
                  {index < interviewers.length - 1 && !isMobile && ', '}
                </span>
              ))]}
        </Detail>
        {description && (
          <Detail icon={<FileTextOutlined aria-hidden style={atFirstLine} />}>
            <span style={{ whiteSpace: 'pre-wrap' }}>Notes: {description}</span>
          </Detail>
        )}
      </Flex>

      {feedback.length > 0 && (
        <Flex component="ul" aria-label={`Feedback: ${of}`} vertical gap={8} style={{ margin: `${token.marginSM}px 0 0`, padding: 0, listStyle: 'none' }}>
          {feedback.map((item) => (
            <FeedbackItem key={item.id} feedback={item} />
          ))}
        </Flex>
      )}

      <Flex wrap align="center" gap={8} style={{ marginTop: 14 }}>
        {isActive && can('meeting:update') && <LinkButton size="small" to={`/meetings/${id}/edit`} {...label('Edit Meeting')} />}
        {isActive && !hasEnded && can('meeting:cancel') && <Button size="small" onClick={() => onAction('cancel')} {...label('Cancel Meeting')} />}
        {isActive && !hasEnded && <Button size="small" loading={isFileComing} onClick={saveCalendarFile} {...label('Add to Calendar')} />}
        {isActive && hasStarted && mayGiveFeedback && <Button size="small" onClick={() => onAction('feedback')} {...label('Add Feedback')} />}
        <Button
          size="small"
          type="text"
          icon={isActivityOpen ? <UpOutlined aria-hidden /> : <DownOutlined aria-hidden />}
          iconPlacement="end"
          aria-expanded={isActivityOpen}
          aria-controls={activityId}
          onClick={() => setIsActivityOpen(!isActivityOpen)}
          {...label('Activity')}
        />
        {can('meeting:delete') && (
          <Button size="small" type="text" danger onClick={() => onAction('delete')} style={{ marginInlineStart: isMobile ? 0 : 'auto' }} {...label('Delete')} />
        )}
      </Flex>

      {/* Under the buttons: empty, it takes no room, and it is there before it is read out */}
      <div role="status" style={{ color: token.colorTextSecondary, marginTop: waking ? token.marginXS : 0 }}>
        {waking && WAKING_MESSAGE}
      </div>

      <div id={activityId}>
        {isActivityOpen && (
          <>
            <Divider style={{ margin: '14px 0 10px' }} />
            <ActivityList meetingId={id} of={of} />
          </>
        )}
      </div>
    </Card>
  );
}

function FeedbackItem({ feedback: { rating, comment, author, createdAt } }: { feedback: Feedback }) {
  const { token } = theme.useToken();
  return (
    <li style={{ padding: '10px 14px', borderRadius: token.borderRadius, background: token.colorBgLayout, overflowWrap: 'anywhere' }}>
      <Flex gap={10}>
        <Typography.Text strong style={{ flex: 'none' }}>{`${rating} / 5`}</Typography.Text>
        <span style={{ whiteSpace: 'pre-wrap', minWidth: 0 }}>{comment}</span>
      </Flex>
      <Typography.Text type="secondary">{`${author.name} · ${formatDay(createdAt)}`}</Typography.Text>
    </li>
  );
}
