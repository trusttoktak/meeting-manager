import { PlusOutlined } from '@ant-design/icons';
import { Alert, Button, Flex, Tabs, theme, Typography } from 'antd';
import { useState } from 'react';
import { Navigate } from 'react-router';
import { errorMessage, WAKING_MESSAGE } from '../api/errors';
import { LinkButton } from '../components/LinkButton';
import { PageStatus } from '../components/PageStatus';
import { useTryAgain } from '../components/useTryAgain';
import { useWaking } from '../components/useWaking';
import { Can } from '../features/auth/Can';
import { toSearch, useMeetingFilters } from '../features/meetings/filters';
import { MeetingCard } from '../features/meetings/MeetingCard';
import { MeetingFilterBar } from '../features/meetings/MeetingFilterBar';
import { NoMeetings } from '../features/meetings/NoMeetings';
import { Pager } from '../features/meetings/Pager';
import { useMeetings } from '../features/meetings/queries';
import type { MeetingView } from '../features/meetings/types';
import { useSearchText } from '../features/meetings/useSearchText';
import { timezoneNote } from '../lib/dates';
import { useIsMobile } from '../theme/useMediaQuery';

const views: Record<MeetingView, { tab: string; title: string }> = {
  upcoming: { tab: 'Upcoming', title: 'Upcoming Meetings' },
  history: { tab: 'History', title: 'Meeting History' },
};

const LOAD_FAILED = "Couldn't load meetings";

export function DashboardPage() {
  const { filters, isIncomplete } = useMeetingFilters();
  if (isIncomplete) return <Navigate to={{ search: toSearch(filters) }} replace />;
  return <Dashboard />;
}

function Dashboard() {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const { filters, change, clear, isFiltered } = useMeetingFilters();
  const [searchText, setSearchText] = useSearchText(filters.q, (q) => change({ q }, { replace: true }));
  const meetings = useMeetings(filters);
  const { data, error, failureReason, isFetching, isPlaceholderData } = meetings;
  // Without data, PageStatus tells about the wait and the error.
  const waking = useWaking(isFetching && data !== undefined, failureReason);
  const tryAgain = useTryAgain(meetings);
  // Whether the list in view came from filters. An empty list that is kept while the next one loads still says what it
  // said, as SPEC 4.2 keeps the list.
  const [isShownFiltered, setIsShownFiltered] = useState(isFiltered);
  if (data && !isPlaceholderData && isShownFiltered !== isFiltered) setIsShownFiltered(isFiltered);

  if (data && !isPlaceholderData && data.data.length === 0 && data.pagination.totalPages > 0) {
    return <Navigate to={{ search: toSearch({ ...filters, page: data.pagination.totalPages }) }} replace />;
  }

  const clearAll = () => {
    setSearchText('');
    clear();
  };

  const goToPage = (page: number) => {
    change({ page });
    document.documentElement.scrollTop = 0;
  };

  const isEmpty = data?.data.length === 0;
  const status = (
    <>
      {waking && <Alert role="none" showIcon type="info" title={WAKING_MESSAGE} style={{ marginBottom: 12 }} />}
      {isEmpty && (
        // Like the list: a screen reader is told that it is about to change.
        <div aria-busy={isPlaceholderData}>
          <NoMeetings view={filters.view} isFiltered={isPlaceholderData ? isShownFiltered : isFiltered} onClear={clearAll} />
        </div>
      )}
    </>
  );

  const list = !data ? (
    // The list of the search before stands in while it tries again (SPEC 4.2).
    <PageStatus query={meetings} title={LOAD_FAILED} level={2} tryAgain={tryAgain} />
  ) : isEmpty ? null : (
    <Flex vertical gap={12}>
      <Flex
        component="ul"
        vertical
        gap={12}
        aria-label="Meetings"
        aria-busy={isPlaceholderData}
        style={{ margin: 0, padding: 0, listStyle: 'none' }}
      >
        {data.data.map((meeting) => (
          <li key={meeting.id}>
            <MeetingCard meeting={meeting} isHistory={filters.view === 'history'} />
          </li>
        ))}
      </Flex>
      {data.pagination.totalPages > 1 && <Pager page={filters.page} totalPages={data.pagination.totalPages} onChange={goToPage} />}
    </Flex>
  );

  return (
    <>
      <Flex vertical={isMobile} justify="space-between" align={isMobile ? 'stretch' : 'center'} gap={12}>
        <div>
          <Typography.Title level={3} aria-level={1} style={{ margin: 0 }}>
            {views[filters.view].title}
          </Typography.Title>
          <Typography.Text type="secondary">{timezoneNote()}</Typography.Text>
        </div>
        <Can permission="meeting:create">
          <LinkButton type="primary" icon={<PlusOutlined aria-hidden />} to="/meetings/new">
            Schedule Meeting
          </LinkButton>
        </Can>
      </Flex>
      <Tabs
        activeKey={filters.view}
        onChange={(view) => change({ view: view as MeetingView })}
        style={{ marginTop: isMobile ? 0 : token.marginXS }}
        items={Object.entries(views).map(([key, { tab }]) => ({
          key,
          label: tab,
          children: key === filters.view && (
            <Flex vertical gap={12}>
              <MeetingFilterBar filters={filters} onChange={change} searchText={searchText} onSearchText={setSearchText} isLoading={isPlaceholderData} />
              <div>
                {/* Always there, because a screen reader only announces what changes inside it */}
                <div role="status">{status}</div>
                {data && error && !waking && (
                  <Alert
                    showIcon
                    type="warning"
                    title={LOAD_FAILED}
                    description={errorMessage(error)}
                    action={<Button size="small" loading={isFetching} {...tryAgain}>Try again</Button>}
                    style={{ marginBottom: 12 }}
                  />
                )}
                {list}
              </div>
            </Flex>
          ),
        }))}
      />
    </>
  );
}
