import { Flex, Typography } from 'antd';
import { useParams } from 'react-router';
import { isNotFound } from '../api/errors';
import { PageStatus } from '../components/PageStatus';
import { RedirectWithMessage } from '../components/RedirectWithMessage';
import { MeetingForm } from '../features/meetings/MeetingForm';
import { useMeetingOnce } from '../features/meetings/queries';
import { NotFoundPage } from './NotFoundPage';

export function EditMeetingPage() {
  const { id = '' } = useParams();
  return <EditMeeting key={id} id={id} />;
}

function EditMeeting({ id }: { id: string }) {
  const query = useMeetingOnce(id);
  if (isNotFound(query.error)) return <NotFoundPage />;
  if (!query.data) return <PageStatus query={query} title="Couldn't load the meeting" />;
  const { status, candidate } = query.data;
  if (status === 'CANCELLED') return <RedirectWithMessage to={`/candidates/${candidate.id}`} text="Cancelled meetings can't be edited" />;
  return (
    <Flex vertical gap={16}>
      <Typography.Title level={3} aria-level={1} style={{ margin: 0 }}>
        Edit Meeting
      </Typography.Title>
      <MeetingForm meeting={query.data} />
    </Flex>
  );
}
