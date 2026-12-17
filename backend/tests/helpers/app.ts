import type { Express } from 'express';
import { createApp, type AppConfig } from '../../src/app.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { createPrismaClient } from '../../src/lib/prisma.js';
import { createSessionToken } from '../../src/lib/session.js';
import { getTestDatabaseUrl } from './test-database-url.js';

export const TEST_SECRET = 'test-only-secret-that-is-long-enough';

export const createTestDatabaseClient = (): PrismaClient => createPrismaClient(getTestDatabaseUrl());

export function createTestApp(db: PrismaClient, config: Partial<AppConfig> = {}): Express {
  return createApp(db, { JWT_SECRET: TEST_SECRET, COOKIE_SECURE: true, TRUST_PROXY: 0, ...config });
}

/** A `Cookie` header for a logged-in user, without going through the rate-limited login. */
export const cookieFor = (user: { id: string }): string => `session=${createSessionToken(user.id, TEST_SECRET)}`;
