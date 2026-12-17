import { Flex, Typography } from 'antd';
import { useSearchParams } from 'react-router';
import { isNotFound } from '../api/errors';
import type { Candidate } from '../api/types';
import { PageStatus } from '../components/PageStatus';
import { RedirectWithMessage } from '../components/RedirectWithMessage';
import { useCandidateOnce } from '../features/candidates/queries';
import { MeetingForm } from '../features/meetings/MeetingForm';
import { NotFoundPage } from './NotFoundPage';

export function NewMeetingPage() {
  const candidateId = useSearchParams()[0].get('candidateId');
  return candidateId ? <NextRound key={candidateId} candidateId={candidateId} /> : <NewMeeting />;
}

function NextRound({ candidateId }: { candidateId: string }) {
  const query = useCandidateOnce(candidateId);
  if (isNotFound(query.error)) return <NotFoundPage />;
  if (!query.data) return <PageStatus query={query} title="Couldn't load the candidate" />;
  if (query.data.outcome !== 'IN_PROGRESS') {
    return <RedirectWithMessage to={`/candidates/${candidateId}`} text="Reopen this candidate to schedule a meeting" />;
  }
  return <NewMeeting candidate={query.data} />;
}

function NewMeeting({ candidate }: { candidate?: Candidate }) {
  return (
    <Flex vertical gap={16}>
      <Typography.Title level={3} aria-level={1} style={{ margin: 0 }}>
        Schedule a New Meeting
      </Typography.Title>
      <MeetingForm candidate={candidate} />
    </Flex>
  );
}
