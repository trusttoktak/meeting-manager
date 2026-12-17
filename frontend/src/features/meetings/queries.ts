import { useQuery } from '@tanstack/react-query';
import { request } from '../../api/client';
import type { MeetingFilters } from './types';

export function useMeetings({ view, status, q, mine, page }: MeetingFilters) {
  const query = { view, status, q: q || undefined, mine, page };
  return useQuery({
    queryKey: ['meetings', 'list', query],
    queryFn: ({ signal }) => request('get', '/meetings', { query, signal }),
    // Keeps the list in view during a search or a change of page, but not under the name of the other tab.
    placeholderData: (previous, previousQuery) =>
      previous?.data.length && (previousQuery?.queryKey[2] as typeof query).view === view ? previous : undefined,
  });
}
