import { useQuery } from '@tanstack/react-query';
import { request } from '../../api/client';

/** The meetings of the user as an interviewer in a period (SPEC 4.9) */
export function useCalendar(from: string, to: string) {
  return useQuery({
    // Under "meetings", which is loaded again after every change of a meeting
    queryKey: ['meetings', 'calendar', from, to],
    queryFn: ({ signal }) => request('get', '/calendar', { query: { from, to }, signal }),
    // Keeps the grid in view while another month loads. Its numbers are not shown: the days are other ones.
    placeholderData: (previous) => previous,
  });
}
