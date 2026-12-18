import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Calendar, Card, Flex, Spin, theme, Typography } from 'antd';
import type { Dayjs } from 'dayjs';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { formatDay, formatMonth, toDateParam } from '../../lib/dates';
import { useIsMobile } from '../../theme/useMediaQuery';

interface MonthCalendarProps {
  /** The chosen day, which also sets the month */
  date: Dayjs;
  today: Dayjs;
  /** Meetings by the day that they start, as DATE_PARAM */
  counts: Map<string, number>;
  /** The meetings of this month are coming: no numbers yet, and a spinner over the days */
  loading: boolean;
  onChoose: (date: Dayjs) => void;
}

/** Days that the arrow keys move by, as in a date grid */
const moves: Record<string, (date: Dayjs) => Dayjs> = {
  ArrowLeft: (date) => date.subtract(1, 'day'),
  ArrowRight: (date) => date.add(1, 'day'),
  ArrowUp: (date) => date.subtract(1, 'week'),
  ArrowDown: (date) => date.add(1, 'week'),
  Home: (date) => date.startOf('week'),
  End: (date) => date.endOf('week').startOf('day'),
  PageUp: (date) => date.subtract(1, 'month'),
  PageDown: (date) => date.add(1, 'month'),
};

const meetingsText = (count: number) => `${count} ${count === 1 ? 'meeting' : 'meetings'}`;

/**
 * The month of a day in the small Calendar of antd (SPEC 4.9). Its cells take a click only, so each day is a button:
 * Tab reaches the chosen day, and the arrow keys move from there.
 */
export function MonthCalendar({ date, today, counts, loading, onChoose }: MonthCalendarProps) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const grid = useRef<HTMLDivElement>(null);
  /** Set when a day button chooses a day: the new one gets the focus, also in a new grid */
  const follow = useRef(false);

  // The panel of antd can take the focus itself, without a name or a use: the days are the stop instead.
  useEffect(() => {
    for (const element of grid.current?.querySelectorAll<HTMLElement>('[tabindex="0"]:not(button)') ?? []) element.tabIndex = -1;
  });

  // The button of the day had the focus, and the new day may be in a new grid.
  const key = toDateParam(date);
  useEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-date="${key}"]`)?.focus();
  }, [key]);

  const chooseDay = (day: Dayjs) => {
    // The same day again leaves the grid as it is, so there is nothing to follow.
    follow.current = !day.isSame(date, 'day');
    onChoose(day);
  };

  const move = (event: KeyboardEvent) => {
    const step = moves[event.key];
    // With Alt, Ctrl, Shift or Meta, the keys belong to the browser, such as Alt+Left for Back.
    const isPlain = !event.altKey && !event.ctrlKey && !event.shiftKey && !event.metaKey;
    if (!step || !isPlain || !(event.target instanceof HTMLElement) || !event.target.dataset.date) return;
    event.preventDefault();
    chooseDay(step(date));
  };

  const goToMonth = (months: number) => {
    const first = date.add(months, 'month').startOf('month');
    onChoose(first.isSame(today, 'month') ? today : first);
  };

  const cell = (day: Dayjs) => {
    const count = counts.get(toDateParam(day)) ?? 0;
    const isChosen = day.isSame(date, 'day');
    const isToday = day.isSame(today, 'day');
    const inMonth = day.isSame(date, 'month');
    // The days of the months before and after are lighter, still at 4.5:1 (SPEC 4): they can be chosen too.
    const numberColor = isChosen ? token.colorTextLightSolid : inMonth ? token.colorText : token.colorTextSecondary;
    return (
      <Button
        type={isChosen ? 'primary' : isToday ? 'default' : 'text'}
        data-date={toDateParam(day)}
        tabIndex={isChosen ? 0 : -1}
        aria-label={count > 0 ? `${formatDay(day)}, ${meetingsText(count)}` : formatDay(day)}
        aria-pressed={isChosen}
        aria-current={isToday ? 'date' : undefined}
        onClick={(event) => {
          // The cell of antd would choose it a second time.
          event.stopPropagation();
          chooseDay(day);
        }}
        style={{
          flexDirection: 'column',
          gap: 2,
          width: '100%',
          maxWidth: 44,
          height: 44,
          padding: 0,
          color: numberColor,
          // Today is outlined in the color of a link, as in the design
          ...(isToday && !isChosen && { borderColor: token.colorLink }),
        }}
      >
        <span style={{ lineHeight: 1 }}>{day.date()}</span>
        {count > 0 && (
          <span
            style={{
              minWidth: 18,
              padding: '0 4px',
              borderRadius: token.borderRadius,
              fontSize: 11,
              lineHeight: '14px',
              fontWeight: token.fontWeightStrong,
              // White on the blue of the chosen day, in both themes, as in the design
              background: isChosen ? token.colorWhite : inMonth ? token.colorPrimaryBg : token.colorFillSecondary,
              // The color of a link, which is light enough on a dark background (SPEC 4: 4.5:1)
              color: isChosen ? token.colorPrimary : inMonth ? token.colorLink : token.colorTextSecondary,
            }}
          >
            {count}
          </span>
        )}
      </Button>
    );
  };

  return (
    <Card ref={grid} onKeyDown={move} styles={{ body: { padding: isMobile ? 12 : 16 } }}>
      {/* Outside the Calendar, which is new for each month: the buttons keep the focus, and the heading stays to be read out. */}
      {/* Tighter on a phone, so that the longest month still fits on one line at 360px */}
      <Flex align="center" gap={isMobile ? 4 : 'small'} style={{ marginBottom: token.marginSM }}>
        <Button icon={<LeftOutlined aria-hidden />} aria-label="Previous month" onClick={() => goToMonth(-1)} />
        <Button icon={<RightOutlined aria-hidden />} aria-label="Next month" onClick={() => goToMonth(1)} />
        <Typography.Title level={2} aria-live="polite" style={{ flex: 1, margin: isMobile ? 0 : '0 0 0 4px', fontSize: isMobile ? 15 : 16 }}>
          {formatMonth(date)}
        </Typography.Title>
        <Button onClick={() => onChoose(today)} style={isMobile ? { paddingInline: 12 } : undefined}>
          Today
        </Button>
      </Flex>
      {/* Over the days only: the header can still be used while a month loads, such as for the next one. */}
      {/* antd reads out everything in a Spin. Here that would be every day of the grid: the month says enough. */}
      <Spin spinning={loading} aria-live="off">
        <Calendar
          // antd shows a new month one render late, in the grid of the old one. A new calendar shows it at once.
          key={formatMonth(date)}
          fullscreen={false}
          value={date}
          fullCellRender={(day, info) => (info.type === 'date' ? <Flex justify="center">{cell(day)}</Flex> : info.originNode)}
          headerRender={() => null}
        />
      </Spin>
    </Card>
  );
}
