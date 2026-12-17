import { http, HttpResponse } from 'msw/http';
import type { ErrorBody, ErrorCode, Permission, Role } from '../api/types';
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

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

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

export function open(method: Method, path: string, handler: (context: Pick<Context, 'body'>) => unknown) {
  return http[method](`/api${path}`, ({ request }) => respond(() => handler({ body: bodyOf(request) })));
}

export function secured(method: Method, path: string, permission: Permission | null, handler: (context: Context) => unknown) {
  return http[method](`/api${path}`, ({ request, params, cookies }) =>
    respond(() => {
      // The cookie keeps the session over a refresh. Node has no cookie jar, so tests rely on the db.
      const userId = db.sessionUserId ?? cookies.session;
      const user = db.users.find((item) => item.id === userId && item.status === 'ACTIVE');
      if (!user) throw new MockError(401, 'UNAUTHENTICATED', 'Please log in.');
      const can = (wanted: Permission) => permissions[user.role].includes(wanted);
      if (permission && !can(permission)) throw forbidden();
      return handler({ query: new URL(request.url).searchParams, id: String(params.id), user, can, body: bodyOf(request) });
    }),
  );
}
