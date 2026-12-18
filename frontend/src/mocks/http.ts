import { http, HttpResponse } from 'msw/http';
import type { Method, Operation, PathWith, Result } from '../api/client';
import type { ErrorBody, ErrorCode, Permission, Role, User } from '../api/types';
import { db } from './db';
import type { Context, Details } from './types';

/** Plumbing of the mock API: errors, session and permission checks. */

const interviewerPermissions: Permission[] = ['meeting:read', 'candidate:read', 'candidate:update-notes', 'feedback:create'];

export const permissions: Record<Role, Permission[]> = {
  INTERVIEWER: interviewerPermissions,
  RECRUITER: [
    ...interviewerPermissions,
    'meeting:create',
    'meeting:update',
    'meeting:cancel',
    'meeting:delete',
    'candidate:update',
    'candidate:update-outcome',
    'feedback:create-any',
    'user:manage',
  ],
};

export class MockError extends Error {
  readonly status: number;
  readonly body: ErrorBody;

  constructor(status: number, code: ErrorCode, message: string, extra: Partial<ErrorBody> = {}) {
    super(message);
    this.status = status;
    this.body = { code, message, ...extra };
  }
}

export const invalid = (details: Details) => new MockError(400, 'VALIDATION_ERROR', 'Please check the form.', { details });
export const notFound = () => new MockError(404, 'NOT_FOUND', 'Not found.');
export const forbidden = () => new MockError(403, 'FORBIDDEN', 'You do not have permission to do this.');

type MaybePromise<T> = T | Promise<T>;

/** What the contract says that the endpoint answers, alone or in a response with its own status or headers. */
type Answer<M extends Method, P extends PathWith<M>> = MaybePromise<Result<Operation<M, P>> | HttpResponse<Result<Operation<M, P>>>>;

/** "/meetings/{id}" of the contract is "/meetings/:id" for MSW. */
const route = (path: string) => `/api${path.replace(/\{(\w+)\}/g, ':$1')}`;

/** Sends what the handler returns: a Response as is, nothing as 204, anything else as JSON. */
async function respond(run: () => unknown) {
  try {
    const result = await run();
    if (result instanceof Response) return result;
    return result === undefined ? new HttpResponse(null, { status: 204 }) : Response.json(result);
  } catch (error) {
    if (error instanceof MockError) return Response.json({ error: error.body }, { status: error.status });
    throw error;
  }
}

const bodyOf =
  (request: Request) =>
  async <T>() =>
    (await request.json()) as T;

export function open<M extends Method, P extends PathWith<M>>(method: M, path: P, handler: (context: Pick<Context, 'body'>) => Answer<M, P>) {
  return http[method](route(path), ({ request }) => respond(() => handler({ body: bodyOf(request) })));
}

/** The user of the session, if the account is still ACTIVE (R10) */
function userOf(cookies: Record<string, string>): User | undefined {
  // The cookie keeps the session over a refresh. Node has no cookie jar, so tests rely on the db.
  const userId = db.sessionUserId ?? cookies.session;
  return db.users.find((item) => item.id === userId && item.status === 'ACTIVE');
}

/** For a path that answers with or without a session, such as /auth/me (SPEC 8) */
export function withOrWithoutSession<M extends Method, P extends PathWith<M>>(
  method: M,
  path: P,
  handler: (user: User | undefined) => Answer<M, P>,
) {
  return http[method](route(path), ({ cookies }) => respond(() => handler(userOf(cookies))));
}

export function secured<M extends Method, P extends PathWith<M>>(
  method: M,
  path: P,
  permission: Permission | null,
  handler: (context: Context) => Answer<M, P>,
) {
  return http[method](route(path), ({ request, params, cookies }) =>
    respond(() => {
      const user = userOf(cookies);
      if (!user) throw new MockError(401, 'UNAUTHENTICATED', 'Please log in.');
      const can = (wanted: Permission) => permissions[user.role].includes(wanted);
      if (permission && !can(permission)) throw forbidden();
      return handler({ query: new URL(request.url).searchParams, id: String(params.id), user, can, body: bodyOf(request) });
    }),
  );
}
