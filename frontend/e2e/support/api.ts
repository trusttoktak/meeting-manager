import { request, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { Operation, PathWith, Result } from '../../src/api/client';
import type { CandidateDetail, ErrorBody, Meeting, MeetingCreateInput, RegisterInput, User, UserUpdateInput } from '../../src/api/types';
import { BASE_URL } from './env.ts';

/**
 * The API as a user, for what the tests prepare and clean up. Each step that a path is about goes through the pages.
 * Paths here have no leading slash, so that they stay under /api/.
 */
export const apiAs = (storageState?: string) => request.newContext({ baseURL: `${BASE_URL}/api/`, storageState });

/** What a GET of the path answers, from the contract */
type Answer<P extends PathWith<'get'>> = Result<Operation<'get', P>>;

/** The error of the API in a few words, without anything that was sent */
async function failure(response: APIResponse, what: string) {
  let reason = '';
  try {
    const body = (await response.json()) as { error?: ErrorBody };
    reason = body.error ? ` ${body.error.code}: ${body.error.message}` : '';
  } catch {
    // Not JSON, such as a page of nginx
  }
  return new Error(`${what} failed with ${response.status()}${reason}`);
}

async function ok(response: APIResponse, what: string) {
  if (!response.ok()) throw await failure(response, what);
  return response;
}

async function json<T>(response: APIResponse, what: string) {
  return (await (await ok(response, what)).json()) as T;
}

export const register = async (api: APIRequestContext, input: RegisterInput) =>
  void (await ok(await api.post('auth/register', { data: input }), 'Sign up'));

export const listUsers = async (api: APIRequestContext) => (await json<Answer<'/users'>>(await api.get('users'), 'Listing users')).data;

export const updateUser = async (api: APIRequestContext, id: string, changes: UserUpdateInput) =>
  json<User>(await api.patch(`users/${id}`, { data: changes }), 'Updating a user');

export const createMeeting = async (api: APIRequestContext, input: MeetingCreateInput) =>
  json<Meeting>(await api.post('meetings', { data: input }), 'Booking a meeting');

export const deleteMeeting = async (api: APIRequestContext, id: string) => void (await ok(await api.delete(`meetings/${id}`), 'Deleting a meeting'));

/** Every meeting that matches the search, in both views */
export async function findMeetings(api: APIRequestContext, q: string) {
  const found: Meeting[] = [];
  for (const view of ['upcoming', 'history']) {
    for (let page = 1; ; page += 1) {
      const params = { view, q, page, pageSize: 50 };
      const result = await json<Answer<'/meetings'>>(await api.get('meetings', { params }), 'Listing meetings');
      found.push(...result.data);
      if (page >= result.pagination.totalPages) break;
    }
  }
  return found;
}

/** A candidate with their meetings and the feedback on them */
export const getCandidate = async (api: APIRequestContext, id: string) =>
  json<CandidateDetail>(await api.get(`candidates/${id}`), 'Getting a candidate');

/** The first page of a view of meetings, as the dashboard asks for it */
export const listMeetings = async (api: APIRequestContext, view: 'upcoming' | 'history') =>
  (await json<Answer<'/meetings'>>(await api.get('meetings', { params: { view, pageSize: 50 } }), 'Listing meetings')).data;
