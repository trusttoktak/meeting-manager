import { LeftOutlined, PlusOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Flex, Tabs, Typography } from 'antd';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { errorMessage, isNotFound, WAKING_MESSAGE } from '../api/errors';
import type { CandidateDetail, MeetingWithFeedback } from '../api/types';
import { LeaveGuard } from '../components/LeaveGuard';
import { LinkButton } from '../components/LinkButton';
import { MailLink } from '../components/MailLink';
import { PageStatus } from '../components/PageStatus';
import { useTryAgain } from '../components/useTryAgain';
import { useWaking } from '../components/useWaking';
import { Can } from '../features/auth/Can';
import { EditCandidateDialog } from '../features/candidates/EditCandidateDialog';
import { InterviewNotes } from '../features/candidates/InterviewNotes';
import { positionLabels } from '../features/candidates/labels';
import { OutcomeSelect } from '../features/candidates/OutcomeSelect';
import { useCandidate } from '../features/candidates/queries';
import type { CandidateDialog } from '../features/candidates/types';
import { MeetingDetails } from '../features/meetings/MeetingDetails';
import type { MeetingView } from '../features/meetings/types';
import { CancelMeetingDialog, DeleteMeetingDialog, FeedbackDialog } from '../features/meetings/MeetingDialogs';
import { timezoneNote } from '../lib/dates';
import { useNow } from '../lib/useNow';
import { useIsMobile } from '../theme/useMediaQuery';
import { NotFoundPage } from './NotFoundPage';

const LOAD_FAILED = "Couldn't load the candidate";

export function CandidatePage() {
  const { id = '' } = useParams();
  // Each entry of the browser history is a visit of its own, also for the same candidate (SPEC 4.4).
  const { key } = useLocation();
  return <CandidateLoader key={`${id} ${key}`} id={id} />;
}

function CandidateLoader({ id }: { id: string }) {
  const query = useCandidate(id);
  const { data, error, isFetching, isFetchedAfterMount, failureReason } = query;
  const waking = useWaking(isFetching, failureReason);
  const tryAgain = useTryAgain(query);
  if (isNotFound(error)) return <NotFoundPage />;
  // Not what was kept from a visit before: the tab is chosen from what the page shows first (SPEC 4.4).
  if (!data || (isFetching && !isFetchedAfterMount)) return <PageStatus query={query} title={LOAD_FAILED} />;
  return (
    <>
      <div role="status">
        {waking && <Alert role="none" showIcon type="info" title={WAKING_MESSAGE} style={{ marginBottom: 16 }} />}
      </div>
      {error && !waking && (
        <Alert
          role="alert"
          showIcon
          type="warning"
          title={LOAD_FAILED}
          description={errorMessage(error)}
          action={<Button size="small" loading={isFetching} {...tryAgain}>Try again</Button>}
          style={{ marginBottom: 16 }}
        />
      )}
      <CandidateSummary candidate={data} />
    </>
  );
}

function CandidateSummary({ candidate }: { candidate: CandidateDetail }) {
  const isMobile = useIsMobile();
  const now = useNow();
  const { id, name, email, position, outcome, upcomingMeetings, history } = candidate;
  // Chosen once each time the page is opened, so it does not change under the user, such as when the last meeting
  // to come is cancelled. Unlike the dashboard, it is not in the address: Back or a refresh chooses again (SPEC 4.4).
  const [view, setView] = useState<MeetingView>(() => (upcomingMeetings.length > 0 ? 'upcoming' : 'history'));
  const [dialog, setDialog] = useState<CandidateDialog>();
  const [isDialogDirty, setIsDialogDirty] = useState(false);
  const [areNotesDirty, setAreNotesDirty] = useState(false);
  /** What opened the dialog, and where to go when that is gone afterwards */
  const opener = useRef<Element | null>(null);
  const fallback = useRef<() => HTMLElement | null>(() => null);
  const tabs = useRef<HTMLDivElement>(null);

  /** Remembers the button with the keyboard on it, for when the page is loaded again without it */
  const rememberOpener = () => {
    const from = document.activeElement;
    opener.current = from;
    // The tab in view, for a button of a meeting. Asked now, because the button may be gone later.
    const isInTabs = from !== null && tabs.current?.contains(from) === true;
    fallback.current = () => (isInTabs ? (tabs.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ?? null) : null);
  };
  const open = (next: CandidateDialog) => {
    rememberOpener();
    setDialog(next);
  };
  const onClosed = () => {
    setDialog(undefined);
    // Without this, the keyboard would start again at the top of the page.
    if (!opener.current?.isConnected) fallback.current()?.focus();
  };

  // The button may also go away later, when a slow server answers after the dialog has closed.
  useEffect(() => {
    if (dialog || !opener.current || opener.current.isConnected) return;
    opener.current = null;
    if (document.activeElement === document.body) fallback.current()?.focus();
  }, [candidate, dialog]);

  const tabItems = [
    { key: 'upcoming', label: `Meeting Info (${upcomingMeetings.length})`, meetings: upcomingMeetings, empty: 'No upcoming meetings' },
    { key: 'history', label: `History (${history.length})`, meetings: history, empty: 'No past meetings' },
  ] as const;

  const cards = (meetings: MeetingWithFeedback[], empty: string) =>
    meetings.length === 0 ? (
      <Card>
        <Typography.Text type="secondary">{empty}</Typography.Text>
      </Card>
    ) : (
      <Flex component="ul" vertical gap={12} style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        {meetings.map((meeting) => (
          <li key={meeting.id}>
            <MeetingDetails meeting={meeting} now={now} onAction={(kind) => open({ kind, meeting })} onCalendarFile={rememberOpener} />
          </li>
        ))}
      </Flex>
    );

  return (
    <Flex vertical gap={20}>
      <LeaveGuard when={isDialogDirty || areNotesDirty} />
      <div>
        <Link to="/">
          <LeftOutlined aria-hidden /> Back to meetings
        </Link>
        <Flex wrap justify="space-between" gap={12} style={{ marginTop: 8 }}>
          {/* The buttons go below when there is no room for a name of this width beside them. */}
          <div style={{ flex: '1 1 300px', minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography.Title level={3} aria-level={1} style={{ margin: 0 }}>
              {name}
            </Typography.Title>
            <Typography.Text type="secondary">
              <MailLink email={email} />
              {isMobile ? <br /> : ' · '}
              Applied for {positionLabels[position]}
            </Typography.Text>
            <br />
            <Typography.Text type="secondary">{timezoneNote()}</Typography.Text>
          </div>
          <Flex wrap align="start" gap={10} style={isMobile ? { width: '100%' } : undefined}>
            <Can permission="candidate:update-outcome">
              <OutcomeSelect candidate={candidate} hasOpenMeetings={upcomingMeetings.some(({ endAt }) => Date.parse(endAt) > now)} />
            </Can>
            <Can permission="candidate:update">
              <Button onClick={() => open({ kind: 'edit', candidate })}>Edit Candidate</Button>
            </Can>
            {outcome === 'IN_PROGRESS' && (
              <Can permission="meeting:create">
                <LinkButton type="primary" block={isMobile} icon={<PlusOutlined aria-hidden />} to={`/meetings/new?candidateId=${id}`}>
                  Schedule Next Round
                </LinkButton>
              </Can>
            )}
          </Flex>
        </Flex>
      </div>

      {/* Tabs instead of two sections, because a candidate with many rounds made the page too long (SPEC 4.4) */}
      <div ref={tabs}>
        <Tabs
          activeKey={view}
          onChange={(key) => setView(key === 'history' ? 'history' : 'upcoming')}
          items={tabItems.map(({ key, label, meetings, empty }) => ({ key, label, children: key === view && cards(meetings, empty) }))}
        />
      </div>
      <Section title="Interview Notes">
        <InterviewNotes candidate={candidate} onDirtyChange={setAreNotesDirty} />
      </Section>

      {dialog?.kind === 'edit' && <EditCandidateDialog candidate={dialog.candidate} onDirtyChange={setIsDialogDirty} onClosed={onClosed} />}
      {dialog?.kind === 'feedback' && <FeedbackDialog meeting={dialog.meeting} onDirtyChange={setIsDialogDirty} onClosed={onClosed} />}
      {dialog?.kind === 'cancel' && <CancelMeetingDialog meeting={dialog.meeting} onClosed={onClosed} />}
      {dialog?.kind === 'delete' && <DeleteMeetingDialog meeting={dialog.meeting} onClosed={onClosed} />}
    </Flex>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <Typography.Title level={2} id={id} tabIndex={-1} style={{ margin: '0 0 10px', fontSize: 18, lineHeight: 1.5 }}>
        {title}
      </Typography.Title>
      {children}
    </section>
  );
}
