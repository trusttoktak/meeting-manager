import { http, HttpResponse } from 'msw/http';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { request, requestFile } from '../../src/api/client';
import { ApiError, errorMessage, UnreachableError } from '../../src/api/errors';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const id = '00000000-0000-4000-8000-000000000001';
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => { throw new Error('expected a failure'); },
    (error: unknown) => error,
  );

describe('request', () => {
  it('builds the path and the query under /api, and skips empty query values', async () => {
    let url = '';
    server.use(http.get('/api/meetings', ({ request: sent }) => {
      url = sent.url;
      return HttpResponse.json({ data: [], pagination: { page: 2, pageSize: 10, total: 0, totalPages: 0 } });
    }));
    const result = await request('get', '/meetings', { query: { q: 'a&b', mine: false, page: 2, status: undefined } });
    expect(result.pagination.page).toBe(2);
    expect(new URL(url).pathname + new URL(url).search).toBe('/api/meetings?q=a%26b&mine=false&page=2');
  });

  it('fills and escapes path parameters', async () => {
    let path = '';
    server.use(http.get('/api/meetings/:id', ({ request: sent }) => {
      path = new URL(sent.url).pathname;
      return HttpResponse.json({});
    }));
    await request('get', '/meetings/{id}', { path: { id: 'a/b' } });
    expect(path).toBe('/api/meetings/a%2Fb');
  });

  it('sends JSON and resolves to undefined on 204', async () => {
    let body: unknown;
    let type: string | null = '';
    server.use(
      http.patch('/api/meetings/:id', async ({ request: sent }) => {
        type = sent.headers.get('content-type');
        body = await sent.json();
        return HttpResponse.json({ id });
      }),
      http.delete('/api/meetings/:id', () => new HttpResponse(null, { status: 204 })),
    );
    await request('patch', '/meetings/{id}', { path: { id }, body: { title: 'Round 2' } });
    expect(type).toBe('application/json');
    expect(body).toEqual({ title: 'Round 2' });
    await expect(request('delete', '/meetings/{id}', { path: { id } })).resolves.toBeUndefined();
  });

  it('turns a contract error into an ApiError with code, details and candidate', async () => {
    const candidate = { id, name: 'Alice', email: 'alice@example.com', position: 'SOFTWARE_ENGINEER', outcome: 'IN_PROGRESS' } as const;
    server.use(http.post('/api/auth/login', () =>
      HttpResponse.json({ error: { code: 'CANDIDATE_EXISTS', message: 'x', details: [{ field: 'candidate.email', message: 'Taken' }], candidate } }, { status: 409 })));
    const error = await failure(request('post', '/auth/login', { body: { email: 'a@b.co', password: 'x' } }));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'CANDIDATE_EXISTS', details: [{ field: 'candidate.email', message: 'Taken' }], candidate });
  });

  it.each([
    ['a proxy error page', () => new HttpResponse('<h1>Bad gateway</h1>', { status: 502, headers: { 'content-type': 'text/html' } }), 502],
    ['JSON that is not a contract error', () => HttpResponse.json({ error: 'nope' }, { status: 503 }), 503],
    ['an unknown error code', () => HttpResponse.json({ error: { code: 'TEAPOT', message: 'x' } }, { status: 418 }), 418],
    ['an HTML page with status 200', () => new HttpResponse('<html>', { headers: { 'content-type': 'text/html' } }), 200],
    ['a network failure', () => HttpResponse.error(), undefined],
  ])('reports %s as UnreachableError', async (_, respond, status) => {
    server.use(http.get('/api/auth/me', respond));
    const error = await failure(request('get', '/auth/me'));
    expect(error).toBeInstanceOf(UnreachableError);
    expect(error).toMatchObject({ status });
  });

  it('keeps an aborted request recognizable', async () => {
    server.use(http.get('/api/auth/me', () => HttpResponse.json({})));
    const controller = new AbortController();
    controller.abort();
    expect(await failure(request('get', '/auth/me', { signal: controller.signal }))).toMatchObject({ name: 'AbortError' });
  });
});

describe('errorMessage', () => {
  it('picks the text from the error code, not from the server message', () => {
    expect(errorMessage(new ApiError(401, { code: 'INVALID_CREDENTIALS', message: 'raw' }))).toBe('Incorrect email or password');
  });

  it('never shows raw library or network text', () => {
    expect(errorMessage(new TypeError('Failed to fetch'))).toBe('Something went wrong. Please try again.');
    expect(errorMessage(new UnreachableError())).toBe("We couldn't reach the server. Please try again.");
  });

  it.each([
    ['a 502', new UnreachableError(502)],
    ['a 503', new UnreachableError(503)],
    ['a 504', new UnreachableError(504)],
    ['a connection that drops after a long wait', new UnreachableError(undefined, true)],
  ])('asks to try again after %s, as nothing waits for the server any more (SPEC 10)', (_, error) => {
    expect(errorMessage(error)).toBe("We couldn't reach the server. Please try again.");
  });
});

describe('requestFile', () => {
  const calendar = (body = 'BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n') =>
    new HttpResponse(body, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="meeting.ics"' } });

  it('gives the calendar file of the escaped path', async () => {
    let path = '';
    server.use(http.get('/api/meetings/:id/ics', ({ request: sent }) => {
      path = new URL(sent.url).pathname;
      return calendar();
    }));
    const file = await requestFile('/meetings/{id}/ics', { path: { id: 'a/b' } });
    expect(await file.text()).toBe('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n');
    expect(path).toBe('/api/meetings/a%2Fb/ics');
  });

  it('turns a contract error into an ApiError', async () => {
    server.use(http.get('/api/meetings/:id/ics', () =>
      HttpResponse.json({ error: { code: 'MEETING_CANCELLED', message: 'x' } }, { status: 409 })));
    const error = await failure(requestFile('/meetings/{id}/ics', { path: { id } }));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'MEETING_CANCELLED' });
  });

  it.each([
    ['a proxy error page', () => new HttpResponse('<h1>Bad gateway</h1>', { status: 502, headers: { 'content-type': 'text/html' } }), 502],
    // What the rewrite to index.html gives when the API is not there: it must not be saved as a calendar.
    ['an HTML page with status 200', () => new HttpResponse('<html>', { headers: { 'content-type': 'text/html' } }), 200],
    ['a network failure', () => HttpResponse.error(), undefined],
  ])('reports %s as UnreachableError', async (_, respond, status) => {
    server.use(http.get('/api/meetings/:id/ics', respond));
    const error = await failure(requestFile('/meetings/{id}/ics', { path: { id } }));
    expect(error).toBeInstanceOf(UnreachableError);
    expect(error).toMatchObject({ status });
  });

  it('keeps an aborted request recognizable', async () => {
    server.use(http.get('/api/meetings/:id/ics', () => new Promise<never>(() => {})));
    const controller = new AbortController();
    const pending = failure(requestFile('/meetings/{id}/ics', { path: { id }, signal: controller.signal }));
    controller.abort();
    expect(await pending).toMatchObject({ name: 'AbortError' });
  });
});
