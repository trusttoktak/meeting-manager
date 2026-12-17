import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createPrismaClient } from '../src/lib/prisma.js';
import { cookieFor, createTestApp, createTestDatabaseClient } from './helpers/app.js';
import { createUser, resetDatabase } from './helpers/database.js';

const up = createTestDatabaseClient();
const down = createPrismaClient('postgresql://meetings:meetings@127.0.0.1:1/meetings_test');

beforeEach(() => resetDatabase(up));
afterAll(() => Promise.all([up.$disconnect(), down.$disconnect()]));

describe('GET /api/health', () => {
  it('answers 200 without a session when the database works', async () => {
    const response = await request(createTestApp(up)).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers 503 SERVICE_UNAVAILABLE without internal details when the database is down', async () => {
    const response = await request(createTestApp(down)).get('/api/health');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      error: { code: 'SERVICE_UNAVAILABLE', message: expect.any(String) as string },
    });
    expect(response.text).not.toMatch(/prisma|127\.0\.0\.1|ECONNREFUSED|meetings_test/i);
  });
});

describe('unknown paths', () => {
  it('need a session like every other path', async () => {
    const response = await request(createTestApp(up)).get('/api/nope');
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: { code: 'UNAUTHENTICATED', message: 'Please log in.' } });
  });

  it('answer 404 NOT_FOUND as JSON with a session', async () => {
    const user = await createUser(up);
    const response = await request(createTestApp(up)).get('/api/nope').set('Cookie', cookieFor(user));
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Not found.' } });
  });
});
