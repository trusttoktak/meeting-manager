import { CloseCircleFilled } from '@ant-design/icons';
import { Button, Card, Skeleton, Typography } from 'antd';
import { ApiError, errorMessage, isWakingError, WAKING_MESSAGE } from '../api/errors';
import { StateCard } from './StateCard';
import { useTryAgain } from './useTryAgain';
import { useWaking } from './useWaking';

interface PageStatusProps {
  query: LoadingQuery;
  title?: string;
  level?: 1 | 2;
  /**
   * From a page that shows what it had before while it tries again, which takes this away meanwhile. The keyboard is
   * followed there, so that it can come back to the button when it fails again.
   */
  tryAgain?: ReturnType<typeof useTryAgain>;
}

interface LoadingQuery {
  isFetching: boolean;
  failureReason: Error | null;
  refetch: () => unknown;
}

/** Stands in for a page, or a part of it, that has no data yet: loading, or failed with a way to try again. */
export function PageStatus({ query, title = "Couldn't load the page", level, tryAgain: fromPage }: PageStatusProps) {
  const { isFetching, failureReason } = query;
  const waking = useWaking(isFetching, failureReason);
  const own = useTryAgain(query);
  const tryAgain = fromPage ?? own;

  if (isFetching) {
    return (
      <Card>
        <div aria-busy="true" aria-label="Loading" role="region">
          <Skeleton active title={false} paragraph={{ rows: 6, width: ['48%', '72%', '48%', '72%', '48%', '72%'] }} />
        </div>
        {/* Outside the busy region, where a screen reader would not announce it */}
        <Typography.Text type="secondary" role="status">
          {waking && WAKING_MESSAGE}
        </Typography.Text>
      </Card>
    );
  }
  return (
    <StateCard
      role="alert"
      level={level}
      icon={<CloseCircleFilled />}
      danger
      title={title}
      description={failureReason instanceof ApiError || isWakingError(failureReason) ? errorMessage(failureReason) : 'Check your connection and try again.'}
      action={<Button {...tryAgain}>Try again</Button>}
    />
  );
}
