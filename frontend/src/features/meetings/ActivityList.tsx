import { Flex, Spin, Typography } from 'antd';
import { useRef, type ReactNode } from 'react';
import { WAKING_MESSAGE } from '../../api/errors';
import { RetryNote } from '../../components/RetryNote';
import { useTryAgain } from '../../components/useTryAgain';
import { useWaking } from '../../components/useWaking';
import { formatDay } from '../../lib/dates';
import { describeActivity } from './activity';
import { useMeetingActivity } from './queries';

/** Who changed what, newest first. Loads when it is shown for the first time. `of` names the meeting for a screen reader. */
export function ActivityList({ meetingId, of }: { meetingId: string; of: string }) {
  const query = useMeetingActivity(meetingId);
  const { data, isFetching, failureReason } = query;
  const waking = useWaking(isFetching, failureReason);
  const part = useRef<HTMLDivElement>(null);
  const { ref, onClick } = useTryAgain(query, () => part.current);
  // Always the same element, where the keyboard can stay while what is in it changes
  const inPart = (content: ReactNode) => <div ref={part}>{content}</div>;

  if (!data && !isFetching) return inPart(<RetryNote text="Couldn't load the activity" onRetry={onClick} buttonRef={ref} of={of} />);
  if (!data) {
    return inPart(
      <Flex role="status" align="center" gap="small">
        <Spin size="small" />
        <Typography.Text type="secondary">{waking ? WAKING_MESSAGE : 'Loading'}</Typography.Text>
      </Flex>,
    );
  }
  return inPart(
    <Flex component="ul" vertical gap={4} style={{ margin: 0, padding: 0, listStyle: 'none', overflowWrap: 'anywhere' }}>
      {data.data.flatMap((entry) =>
        describeActivity(entry).map((text) => (
          <li key={entry.id + text}>
            <Typography.Text type="secondary">{`${text} · ${formatDay(entry.createdAt)}`}</Typography.Text>
          </li>
        )),
      )}
    </Flex>,
  );
}
