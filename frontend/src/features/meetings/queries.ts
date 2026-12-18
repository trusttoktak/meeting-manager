import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { request, requestFile } from '../../api/client';
import { ApiError, lastErrorMessage } from '../../api/errors';
import { retryWhileWaking } from '../../api/queryClient';
import type { FeedbackInput } from '../../api/types';
import { saveFile } from '../../lib/saveFile';
import type { MeetingFilters, Period, SaveInput } from './types';

export function useMeetings({ view, status, q, mine, page }: MeetingFilters) {
  const query = { view, status, q: q || undefined, mine, page };
  return useQuery({
    queryKey: ['meetings', 'list', query],
    queryFn: ({ signal }) => request('get', '/meetings', { query, signal }),
    // Keeps the list in view during a search or a change of page, also when nothing was found, but not under the name of
    // the other tab (SPEC 4.2). A page past the end is no list: the dashboard goes to the last page meanwhile.
    placeholderData: (previous, previousQuery) =>
      previous && (previous.data.length > 0 || previous.pagination.totalPages === 0) && (previousQuery?.queryKey[2] as typeof query | undefined)?.view === view
        ? previous
        : undefined,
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

/** Who changed what, for a meeting whose activity is open */
export function useMeetingActivity(id: string) {
  return useQuery({
    queryKey: ['meetings', 'activity', id],
    queryFn: ({ signal }) => request('get', '/meetings/{id}/activity', { path: { id }, signal }),
  });
}

/** Everything that shows meetings, except the activity of one that was deleted, which may still be open */
const reload = (client: QueryClient, deletedId?: string) =>
  Promise.all(
    ['meetings', 'candidates', 'interviewers'].map((key) =>
      client.invalidateQueries({ queryKey: [key], predicate: ({ queryKey }) => !deletedId || queryKey[2] !== deletedId }),
    ),
  );

/** How long a dialog stays open for the page behind it. A sleeping server would keep it open for a minute. */
const RELOAD_WAIT = 2_000;

/** A change of one meeting. Someone else may have cancelled or deleted it first, so a failure reloads too. */
function useMeetingChange<Input>(send: (input: Input) => Promise<unknown>, text: string, deletedId?: string) {
  const client = useQueryClient();
  const { message } = App.useApp();
  return useMutation({
    mutationFn: send,
    onSuccess: () => {
      void message.success(text);
      // So that the dialog closes over the new state
      return Promise.race([reload(client, deletedId), new Promise((resolve) => setTimeout(resolve, RELOAD_WAIT))]);
    },
    onError: () => void reload(client),
  });
}

export const useCancelMeeting = (id: string) =>
  useMeetingChange<void>(() => request('post', '/meetings/{id}/cancel', { path: { id } }), 'Meeting cancelled');

export const useDeleteMeeting = (id: string) =>
  useMeetingChange<void>(() => request('delete', '/meetings/{id}', { path: { id } }), 'Meeting deleted', id);

export const useAddFeedback = (id: string) =>
  useMeetingChange((body: FeedbackInput) => request('post', '/meetings/{id}/feedback', { path: { id }, body }), 'Feedback saved');

/** One per meeting, so that a second press is noticed before the button shows that it is busy */
export const calendarFileKey = (id: string) => ['calendar-file', id];

/** Saves the calendar file of a meeting, and says why when it cannot (SPEC 4.4). */
export function useCalendarFile(id: string) {
  const client = useQueryClient();
  const { message } = App.useApp();
  return useMutation({
    mutationKey: calendarFileKey(id),
    // A GET, so it can wait for a sleeping server like a page does.
    ...retryWhileWaking,
    // The name that the contract gives the file
    mutationFn: async () => saveFile(await requestFile('/meetings/{id}/ics', { path: { id } }), 'meeting.ics'),
    onError: (error) => {
      // An expired session goes to Login instead, like everywhere else.
      if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') return;
      // It has stopped trying, so not "Waking up the server" any more
      void message.error(lastErrorMessage(error));
      // Someone else may have cancelled or deleted the meeting.
      if (error instanceof ApiError) void reload(client);
    },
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
