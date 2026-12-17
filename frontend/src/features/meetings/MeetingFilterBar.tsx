import { LoadingOutlined, SearchOutlined } from '@ant-design/icons';
import { Checkbox, Flex, Input, Select, theme } from 'antd';
import type { Meeting } from '../../api/types';
import { useIsMobile } from '../../theme/useMediaQuery';
import { MAX_SEARCH } from './filters';
import { statusLabels } from './labels';
import type { MeetingFilters } from './types';

interface MeetingFilterBarProps {
  filters: MeetingFilters;
  onChange: (changes: Partial<MeetingFilters>) => void;
  /** Runs ahead of the filter while the user is typing */
  searchText: string;
  onSearchText: (text: string) => void;
  /** The list still shows the meetings from before the change */
  isLoading: boolean;
}

const ALL = 'ALL';
type StatusChoice = Meeting['status'] | typeof ALL;
const statuses = Object.keys(statusLabels) as Meeting['status'][];
const statusOptions: { value: StatusChoice; label: string }[] = [
  { value: ALL, label: 'All' },
  ...statuses.map((value) => ({ value, label: statusLabels[value] })),
];

export function MeetingFilterBar({ filters, onChange, searchText, onSearchText, isLoading }: MeetingFilterBarProps) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  return (
    <Flex wrap align="center" gap={12}>
      <Input
        type="search"
        prefix={isLoading ? <LoadingOutlined aria-hidden /> : <SearchOutlined aria-hidden />}
        placeholder="Search candidate or title"
        aria-label="Search candidate or title"
        maxLength={MAX_SEARCH}
        value={searchText}
        onChange={(event) => onSearchText(event.target.value)}
        // On a row of its own on a phone (SPEC 4.8)
        style={{ flex: isMobile ? '1 1 100%' : '1 1 300px' }}
      />
      <Select<StatusChoice>
        aria-label="Status"
        prefix="Status:"
        options={statusOptions}
        value={filters.status ?? ALL}
        onChange={(value) => onChange({ status: value === ALL ? undefined : value })}
        style={{ minWidth: 160 }}
      />
      <Checkbox
        checked={filters.mine}
        onChange={(event) => onChange({ mine: event.target.checked })}
        // As easy to tap as the fields beside it
        style={{ alignItems: 'center', minHeight: token.controlHeight }}
      >
        My interviews only
      </Checkbox>
    </Flex>
  );
}
