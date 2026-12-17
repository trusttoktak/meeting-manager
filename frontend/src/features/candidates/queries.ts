import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { request } from '../../api/client';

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
