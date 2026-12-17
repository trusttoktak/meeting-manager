import express, { Router, type Express } from 'express';
import helmet from 'helmet';
import type { PrismaClient } from './generated/prisma/client.js';
import type { Env } from './lib/env.js';
import { AppError, notFound } from './lib/errors.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler } from './middleware/error-handler.js';
import { authRoutes, publicAuthRoutes } from './modules/auth/routes.js';
import { candidateRoutes } from './modules/candidates/routes.js';
import { calendarRoutes, meetingRoutes } from './modules/meetings/routes.js';
import { interviewerRoutes, userRoutes } from './modules/users/routes.js';

export type AppConfig = Pick<Env, 'JWT_SECRET' | 'COOKIE_SECURE' | 'TRUST_PROXY'>;

/** Builds the app without opening a port, so that tests can use it directly. */
export function createApp(db: PrismaClient, config: AppConfig): Express {
  const app = express();
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet());

  const api = Router();
  api.get('/health', async (_request, response) => {
    try {
      await db.$queryRaw`SELECT 1`;
    } catch (cause) {
      throw new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is temporarily unavailable.', { cause });
    }
    response.json({ status: 'ok' });
  });
  api.use('/auth', publicAuthRoutes(db, config));

  // Everything below needs a session, including paths that do not exist.
  api.use(authenticate(db, config.JWT_SECRET));
  api.use('/auth', authRoutes());
  api.use('/meetings', meetingRoutes(db));
  api.use('/calendar', calendarRoutes(db));
  api.use('/candidates', candidateRoutes(db));
  api.use('/interviewers', interviewerRoutes(db));
  api.use('/users', userRoutes(db));

  app.use('/api', api);
  app.use(() => {
    throw notFound();
  });
  app.use(errorHandler);
  return app;
}
