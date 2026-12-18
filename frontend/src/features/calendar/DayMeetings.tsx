import { RightOutlined } from "@ant-design/icons";
import { Card, Flex, Spin, theme, Typography } from "antd";
import type { Dayjs } from "dayjs";
import { useId } from "react";
import { Link } from "react-router";
import type { Meeting } from "../../api/types";
import { formatTimes, formatWeekday } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import { useIsMobile } from "../../theme/useMediaQuery";
import { candidateHeading } from "../candidates/labels";
import { PillTag } from "../meetings/StatusTag";

interface DayMeetingsProps {
  date: Dayjs;
  /** Of that day, by start time. None while its month loads, when they are not known yet. */
  meetings?: Meeting[];
}

/** The meetings of the chosen day, each a way to Candidate Summary (SPEC 4.9) */
export function DayMeetings({ date, meetings }: DayMeetingsProps) {
  const { token } = theme.useToken();
  const headingId = useId();
  const count = meetings?.length ?? 0;

  return (
    <Card
      styles={{ body: { padding: "16px 20px" } }}
      style={{ height: "100%" }}
    >
      {/* Its month loads. Not read out, as the heading of the month is. */}
      <Spin spinning={!meetings} aria-live="off">
        <section aria-labelledby={headingId}>
          <Flex
            justify="space-between"
            align="center"
            gap="small"
            style={{
              paddingBottom: 12,
              borderBottom: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <Typography.Title
              id={headingId}
              level={2}
              style={{ margin: 0, fontSize: 16 }}
            >
              {formatWeekday(date)}
            </Typography.Title>
            {count > 0 && (
              <Typography.Text type="secondary">{`${count} ${count === 1 ? "meeting" : "meetings"}`}</Typography.Text>
            )}
          </Flex>
          {!meetings ? (
            // Keeps the height of an empty day, under the spinner
            <div style={{ height: 120 }} />
          ) : count === 0 ? (
            <Typography.Paragraph
              type="secondary"
              style={{ margin: 0, padding: "48px 0", textAlign: "center" }}
            >
              No meetings on this day
            </Typography.Paragraph>
          ) : (
            <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {meetings.map((meeting) => (
                <li
                  key={meeting.id}
                  style={{
                    borderBottom: `1px solid ${token.colorBorderSecondary}`,
                  }}
                >
                  <DayMeeting meeting={meeting} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </Spin>
    </Card>
  );
}

function DayMeeting({
  meeting: { title, startAt, endAt, candidate },
}: {
  meeting: Meeting;
}) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const now = useNow();
  const heading = candidateHeading(candidate);
  const ended = Date.parse(endAt) <= now && <PillTag>Ended</PillTag>;
  const when = (
    <span style={{ whiteSpace: "nowrap" }}>{formatTimes(startAt, endAt)}</span>
  );

  return (
    <Link
      to={`/candidates/${candidate.id}`}
      style={{ display: "block", padding: "16px 0", color: token.colorText }}
    >
      <Flex align="center" gap={isMobile ? "small" : "large"}>
        <Flex
          vertical={!isMobile}
          wrap
          gap={isMobile ? 4 : "large"}
          style={{ flex: 1, minWidth: 0 }}
        >
          {isMobile ? (
            <Flex align="center" gap="small" wrap style={{ width: "100%" }}>
              {when}
              {ended}
            </Flex>
          ) : null}
          <Flex gap="large" style={{ width: "100%" }}>
            {!isMobile && (
              <Flex
                vertical
                align="start"
                gap={6}
                style={{ flex: "none", width: 150 }}
              >
                {when}
                {ended}
              </Flex>
            )}
            <Flex
              vertical
              gap={2}
              style={{ minWidth: 0, overflowWrap: "anywhere" }}
            >
              <Typography.Text strong style={{ fontSize: 15 }}>
                {heading}
              </Typography.Text>
              {/* The round, as on the cards of the dashboard */}
              {title !== heading && (
                <Typography.Text type="secondary">{title}</Typography.Text>
              )}
            </Flex>
          </Flex>
        </Flex>
        <RightOutlined aria-hidden style={{ color: token.colorTextTertiary }} />
      </Flex>
    </Link>
  );
}
