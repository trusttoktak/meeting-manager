import type { RequestHandler } from 'express';
import type { PrismaClient } from '../generated/prisma/client.js';
import { forbidden, unauthenticated } from '../lib/errors.js';
import { hasPermission, type Permission } from '../lib/permissions.js';
import { readSessionCookie, readSessionToken } from '../lib/session.js';
import type { SessionUser } from '../modules/auth/types.js';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by `authenticate`. Read it with `currentUser`. */
    user?: SessionUser;
  }
}

/** Loads the user on every request, so that a new role or a closed account takes effect at once (R10). */
export function authenticate(db: PrismaClient, secret: string): RequestHandler {
  return async (request, _response, next) => {
    const token = readSessionCookie(request.headers.cookie);
    const id = token ? readSessionToken(token, secret) : null;
    if (!id) throw unauthenticated();

    const user = await db.user.findUnique({
      where: { id, status: 'ACTIVE' },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) throw unauthenticated();

    request.user = user;
    next();
  };
}

/** Put this before the body is parsed, because permission errors come before every other error (R7). */
export function requirePermission(permission: Permission): RequestHandler {
  return (request, _response, next) => {
    if (!hasPermission(currentUser(request), permission)) throw forbidden();
    next();
  };
}

export function currentUser(request: { user?: SessionUser }): SessionUser {
  if (!request.user) throw unauthenticated();
  return request.user;
}
