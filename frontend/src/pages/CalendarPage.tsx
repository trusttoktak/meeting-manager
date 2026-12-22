import { Alert, Col, Flex, Row, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { WAKING_MESSAGE } from '../api/errors';
import type { Meeting } from '../api/types';
import { PageStatus } from '../components/PageStatus';
import { useTryAgain } from '../components/useTryAgain';
import { useWaking } from '../components/useWaking';
import { DayMeetings } from '../features/calendar/DayMeetings';
import { MonthCalendar } from '../features/calendar/MonthCalendar';
import { useCalendar } from '../features/calendar/queries';
import { monthGrid, parseDateParam, timezoneNote, toDateParam } from '../lib/dates';

/** The meetings of the user as an interviewer, a month at a time (SPEC 4.9) */
export function CalendarPage() {
  const [params, setParams] = useSearchParams();
  const today = dayjs().startOf('day');
  const asked = params.get('date');
  const chosen = useMemo(() => parseDateParam(asked), [asked]);
  const date = chosen ?? today;

  // No date, or one that is not a day: today, without a step back to it
  useEffect(() => {
    if (!chosen) setParams({ date: toDateParam(dayjs()) }, { replace: true });
  }, [chosen, setParams]);

  const { start, end } = monthGrid(date);
  const calendar = useCalendar(start.toISOString(), end.toISOString());
  // Without data, or after a failure, PageStatus stands in and tells about the wait itself.
  const showsStatus = calendar.isError || !calendar.data;
  // Otherwise another month or a newer copy is coming (SPEC 10).
  const waking = useWaking(calendar.isFetching && !showsStatus, calendar.failureReason);
  // Here, as the month before stands in for PageStatus while it tries again
  const tryAgain = useTryAgain(calendar);
  // While another month loads, the grid stays without numbers: the old ones belong to other days.
  const meetings = calendar.isPlaceholderData ? undefined : calendar.data?.data;
  const byDay = useMemo(() => {
    const days = new Map<string, Meeting[]>();
    for (const meeting of meetings ?? []) {
      // Counted on the day that it starts
      const key = toDateParam(meeting.startAt);
      days.set(key, [...(days.get(key) ?? []), meeting]);
    }
    return days;
  }, [meetings]);
  const counts = useMemo(() => new Map([...byDay].map(([key, list]) => [key, list.length])), [byDay]);

  // Another month is a step in the history of the browser. Another day of the same month is not.
  const choose = (next: Dayjs) =>
    setParams({ date: toDateParam(next) }, { replace: next.isSame(date, 'month') });

  return (
    <Flex vertical gap="large">
      <div>
        <Typography.Title level={3} aria-level={1} style={{ margin: 0 }}>
          My Calendar
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
          Meetings where you are an interviewer. Cancelled meetings are not shown.
        </Typography.Paragraph>
        <Typography.Text type="secondary">{timezoneNote()}</Typography.Text>
        {/* There from the start, so that it is read out. Empty, it takes no room. */}
        <div role="status">{waking && <Alert role="none" showIcon type="info" title={WAKING_MESSAGE} style={{ marginTop: 12 }} />}</div>
      </div>
      {showsStatus ? (
        <PageStatus query={calendar} title="Couldn't load your calendar" level={2} tryAgain={tryAgain} />
      ) : (
        <Row gutter={[24, 16]}>
          <Col xs={24} lg={9}>
            <MonthCalendar date={date} today={today} counts={counts} loading={!meetings} onChoose={choose} />
          </Col>
          <Col xs={24} lg={15}>
            <DayMeetings date={date} meetings={meetings && (byDay.get(toDateParam(date)) ?? [])} />
          </Col>
        </Row>
      )}
    </Flex>
  );
}
