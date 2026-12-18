import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { request } from '../../api/client';
import { retryWhileWaking } from '../../api/queryClient';
import type { Candidate, CandidateDetail, CandidateUpdateInput } from '../../api/types';

const detailKey = (id: string) => ['candidates', 'detail', id];

/** Everything on the Candidate Summary page */
export function useCandidate(id: string) {
  return useQuery({
    queryKey: detailKey(id),
    queryFn: ({ signal }) => request('get', '/candidates/{id}', { path: { id }, signal }),
  });
}

/**
 * Loads a candidate again, as a list may be older than a change by someone else. A mutation, so that only the answer to
 * the last call reaches its callbacks, none after reset() and none once the form is gone.
 */
export function useReloadCandidate() {
  return useMutation({
    // A GET, so it can wait for a sleeping server like a page does (SPEC 10).
    ...retryWhileWaking,
    mutationFn: (id: string) => request('get', '/candidates/{id}', { path: { id } }),
  });
}

/** Every change of a candidate answers with the whole page. */
function useChange<Input>(id: string, send: (input: Input) => Promise<CandidateDetail>, textFor: (input: Input) => string) {
  const client = useQueryClient();
  const { message } = App.useApp();
  return useMutation({
    mutationFn: send,
    onSuccess: async (detail, input) => {
      void message.success(textFor(input));
      // An answer from before the change may still be on its way.
      await client.cancelQueries({ queryKey: detailKey(id) });
      client.setQueryData(detailKey(id), detail);
      // The dashboard and the search show the name too. The page itself may have changed since this answer was made.
      for (const key of ['meetings', 'candidates']) void client.invalidateQueries({ queryKey: [key] });
    },
    onError: () => void client.invalidateQueries({ queryKey: detailKey(id) }),
  });
}

export const useUpdateCandidate = (id: string) =>
  useChange(id, (body: CandidateUpdateInput) => request('patch', '/candidates/{id}', { path: { id }, body }), () => 'Changes saved');

export const useSetOutcome = (id: string) =>
  useChange(id, (outcome: Candidate['outcome']) => request('put', '/candidates/{id}/outcome', { path: { id }, body: { outcome } }), () => 'Outcome saved');

/** The notes of the user. An empty text deletes them. */
export const useSaveNotes = (id: string) =>
  useChange(
    id,
    (body: string) => request('put', '/candidates/{id}/notes', { path: { id }, body: { body } }),
    (body) => (body ? 'Notes saved' : 'Notes deleted'),
  );

/** Up to 10 candidates whose name or email contains the text */
export function useCandidateSearch(q: string, enabled: boolean) {
  return useQuery({
    queryKey: ['candidates', 'search', q],
    queryFn: ({ signal }) => request('get', '/candidates', { query: { q }, signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Loaded once per visit: a form must not change under the hands of the user. */
export function useCandidateOnce(id: string) {
  return useQuery({
    // Not under "candidates", which is reloaded after every save.
    queryKey: ['candidate-to-book', id],
    queryFn: ({ signal }) => request('get', '/candidates/{id}', { path: { id }, signal }),
    staleTime: Infinity,
    gcTime: 0,
  });
}
