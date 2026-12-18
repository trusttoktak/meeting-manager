import { request, requestFile } from '../../src/api/client';

/** Never runs. `npm run typecheck` fails if one of these lines starts to compile. */
export function contractMisuse() {
  // @ts-expect-error unknown path
  void request('get', '/nope');
  // @ts-expect-error method that the path does not have
  void request('put', '/meetings');
  // @ts-expect-error missing path parameter
  void request('get', '/meetings/{id}');
  // @ts-expect-error missing body
  void request('post', '/auth/login');
  // @ts-expect-error wrong query value
  void request('get', '/meetings', { query: { view: 'past' } });
  // @ts-expect-error query on an endpoint that has none
  void request('get', '/auth/me', { query: { page: 1 } });
  // @ts-expect-error a calendar file is not JSON: ask for it with requestFile
  void request('get', '/meetings/{id}/ics', { path: { id: '1' } });
  // @ts-expect-error JSON is asked for with request
  void requestFile('/meetings');
  // @ts-expect-error missing path parameter
  void requestFile('/meetings/{id}/ics');
  // @ts-expect-error cancelling has its own endpoint
  void request('patch', '/meetings/{id}', { path: { id: '1' }, body: { status: 'CANCELLED' } });
}
