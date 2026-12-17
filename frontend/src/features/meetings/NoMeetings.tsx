import { CalendarOutlined, SearchOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { LinkButton } from '../../components/LinkButton';
import { StateCard } from '../../components/StateCard';
import { useAuth } from '../auth/useAuth';
import type { MeetingView } from './types';

interface NoMeetingsProps {
  view: MeetingView;
  isFiltered: boolean;
  onClear: () => void;
}

export function NoMeetings({ view, isFiltered, onClear }: NoMeetingsProps) {
  const canSchedule = useAuth().can('meeting:create');
  if (isFiltered) {
    return (
      <StateCard
        level={2}
        icon={<SearchOutlined />}
        title="No meetings match your search"
        description="Try another name or status."
        action={<Button onClick={onClear}>Clear filters</Button>}
      />
    );
  }
  if (view === 'history') {
    return (
      <StateCard level={2} icon={<CalendarOutlined />} title="No past meetings" description="Meetings appear here after they end or are cancelled." />
    );
  }
  return (
    <StateCard
      level={2}
      icon={<CalendarOutlined />}
      title="No upcoming meetings"
      description={canSchedule ? 'Schedule the first one to get started.' : 'You have no interviews scheduled yet.'}
      action={canSchedule && <LinkButton type="primary" to="/meetings/new">Schedule Meeting</LinkButton>}
    />
  );
}
