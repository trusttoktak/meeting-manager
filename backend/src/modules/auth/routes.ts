import express, { Router } from 'express';
import type { AppConfig } from '../../app.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from '../../lib/session.js';
import { currentUser } from '../../middleware/auth.js';
import { limitAttempts } from '../../middleware/rate-limit.js';
import { loginSchema, registerSchema } from './schema.js';
import { login, register, toSession } from './service.js';

/** Routes that work without a session. */
export function publicAuthRoutes(db: PrismaClient, config: AppConfig): Router {
  const router = Router();
  const cookieOptions = sessionCookieOptions(config.COOKIE_SECURE);

  router.post('/register', limitAttempts(), express.json(), async (request, response) => {
    response.status(201).json(await register(db, registerSchema.parse(request.body ?? {})));
  });

  router.post('/login', limitAttempts(), express.json(), async (request, response) => {
    const session = await login(db, loginSchema.parse(request.body ?? {}));
    response.cookie(SESSION_COOKIE, createSessionToken(session.user.id, config.JWT_SECRET), cookieOptions);
    response.json(session);
  });

  router.post('/logout', (_request, response) => {
    response.clearCookie(SESSION_COOKIE, cookieOptions).status(204).end();
  });

  return router;
}

export function authRoutes(): Router {
  const router = Router();

  router.get('/me', (request, response) => {
    response.json(toSession(currentUser(request)));
  });

  return router;
}
