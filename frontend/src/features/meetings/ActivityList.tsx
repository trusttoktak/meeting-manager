import { Flex, Spin, Typography } from 'antd';
import { WAKING_MESSAGE } from '../../api/errors';
import { RetryNote } from '../../components/RetryNote';
import { useWaking } from '../../components/useWaking';
import { formatDay } from '../../lib/dates';
import { describeActivity } from './activity';
import { useMeetingActivity } from './queries';

/** Who changed what, newest first. Loads when it is shown for the first time. */
export function ActivityList({ meetingId }: { meetingId: string }) {
  const { data, isFetching, failureReason, refetch } = useMeetingActivity(meetingId);
  const waking = useWaking(isFetching, failureReason);

  if (!data && !isFetching) return <RetryNote text="Couldn't load the activity" onRetry={() => void refetch()} />;
  if (!data) {
    return (
      <Flex role="status" align="center" gap="small">
        <Spin size="small" />
        <Typography.Text type="secondary">{waking ? WAKING_MESSAGE : 'Loading'}</Typography.Text>
      </Flex>
    );
  }
  return (
    <Flex component="ul" vertical gap={4} style={{ margin: 0, padding: 0, listStyle: 'none', overflowWrap: 'anywhere' }}>
      {data.data.flatMap((entry) =>
        describeActivity(entry).map((text) => (
          <li key={entry.id + text}>
            <Typography.Text type="secondary">{`${text} · ${formatDay(entry.createdAt)}`}</Typography.Text>
          </li>
        )),
      )}
    </Flex>
  );
}
