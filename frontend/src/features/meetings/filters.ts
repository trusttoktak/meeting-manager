import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { statusLabels } from './labels';
import type { MeetingFilters } from './types';

/** What the API accepts */
export const MAX_SEARCH = 200;

const isStatus = (value: string | null): value is NonNullable<MeetingFilters['status']> => value !== null && Object.hasOwn(statusLabels, value);

/** Anything in the address that makes no sense counts as not given. */
export function readFilters(params: URLSearchParams, mineByDefault: boolean): MeetingFilters {
  const status = params.get('status');
  const mine = params.get('mine');
  const page = Number(params.get('page'));
  return {
    view: params.get('view') === 'history' ? 'history' : 'upcoming',
    q: (params.get('q') ?? '').trim().slice(0, MAX_SEARCH),
    status: isStatus(status) ? status : undefined,
    mine: mine === 'true' || (mine !== 'false' && mineByDefault),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

/** Always names `mine`, because its default is not the same for everyone who opens a shared link. */
export function toSearch({ view, q, status, mine, page }: MeetingFilters) {
  const params = new URLSearchParams();
  if (view !== 'upcoming') params.set('view', view);
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  params.set('mine', String(mine));
  if (page > 1) params.set('page', String(page));
  return `?${params.toString()}`;
}

export const isFiltered = ({ q, status, mine }: MeetingFilters, mineByDefault: boolean) =>
  q !== '' || status !== undefined || mine !== mineByDefault;

export function useMeetingFilters() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  // Someone who cannot create meetings is here for their own interviews.
  const mineByDefault = !useAuth().can('meeting:create');
  const filters = readFilters(params, mineByDefault);

  /** Goes back to page 1, unless the change is about the page. */
  const change = (changes: Partial<MeetingFilters>, options?: { replace: boolean }) =>
    void navigate({ search: toSearch({ ...filters, page: 1, ...changes }) }, options);

  return {
    filters,
    change,
    clear: () => change({ q: '', status: undefined, mine: mineByDefault }),
    isFiltered: isFiltered(filters, mineByDefault),
    /** The address does not say yet whose meetings it shows. */
    isIncomplete: !['true', 'false'].includes(params.get('mine') ?? ''),
  };
}
