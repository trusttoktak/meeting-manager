import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { request } from '../../api/client';
import type { MeetingFilters, Period, SaveInput } from './types';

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

/** Loaded once per visit: a form must not change under the hands of the user. */
export function useMeetingOnce(id: string) {
  return useQuery({
    // Not under "meetings", which is reloaded after every save.
    queryKey: ['meeting-to-edit', id],
    queryFn: ({ signal }) => request('get', '/meetings/{id}', { path: { id }, signal }),
    staleTime: Infinity,
    gcTime: 0,
  });
}

/** Everyone who can be an interviewer */
export function useInterviewers() {
  return useQuery({
    queryKey: ['interviewers'],
    queryFn: ({ signal }) => request('get', '/interviewers', { signal }),
  });
}

/** The same people, with who is free in a period. The meeting being edited does not count. */
export function useAvailability(period: Period | null, excludeMeetingId?: string) {
  return useQuery({
    queryKey: ['interviewers', 'at', period, excludeMeetingId],
    queryFn: ({ signal }) => request('get', '/interviewers', { query: { ...period, excludeMeetingId }, signal }),
    enabled: period !== null,
  });
}

export function useSaveMeeting() {
  const client = useQueryClient();
  const { message } = App.useApp();
  return useMutation({
    mutationFn: (input: SaveInput) =>
      'create' in input
        ? request('post', '/meetings', { body: input.create })
        : request('patch', '/meetings/{id}', { path: { id: input.id }, body: input.changes }),
    // Here and not in the form, so that it is also told after the user has left the form.
    onSuccess: (_, input) => {
      void message.success('create' in input ? 'Meeting booked' : 'Changes saved');
      for (const key of ['meetings', 'candidates', 'interviewers']) void client.invalidateQueries({ queryKey: [key] });
    },
    // Someone may have taken the time. Reloading the rest could close the form and lose what was entered.
    onError: () => void client.invalidateQueries({ queryKey: ['interviewers'] }),
  });
}
