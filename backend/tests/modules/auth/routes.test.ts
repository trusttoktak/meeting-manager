import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { AppConfig } from '../../../src/app.js';
import { hashPassword } from '../../../src/lib/password.js';
import { TEST_SECRET, cookieFor, createTestApp, createTestDatabaseClient } from '../../helpers/app.js';
import { createUser, resetDatabase } from '../../helpers/database.js';

const db = createTestDatabaseClient();
const PASSWORD = 'Interview#2026';
const EMAIL = 'dan@example.com';
const INVALID_CREDENTIALS = { error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password' } };
const UNAUTHENTICATED = { error: { code: 'UNAUTHENTICATED', message: 'Please log in.' } };

let passwordHash: string;
beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD);
});
beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

// A new app for every call, so that the rate limit of one test never reaches another.
const login = (body: object, config?: Partial<AppConfig>) =>
  request(createTestApp(db, config)).post('/api/auth/login').send(body);
const me = (cookie?: string) => {
  const call = request(createTestApp(db)).get('/api/auth/me');
  return cookie === undefined ? call : call.set('Cookie', cookie);
};
const setCookie = (response: request.Response) => String(response.headers['set-cookie'] ?? '');
const codeOf = (response: request.Response) => (response.body as { error?: { code?: string } }).error?.code;

describe('POST /api/auth/login', () => {
  it('returns the session and sets a protected cookie for 8 hours', async () => {
    const user = await createUser(db, 'Dan', { email: EMAIL, passwordHash });
    const response = await login({ email: EMAIL, password: PASSWORD });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: { id: user.id, name: 'Dan', email: EMAIL, role: 'INTERVIEWER' },
      permissions: expect.arrayContaining(['meeting:read', 'feedback:create']) as string[],
    });
    const cookie = setCookie(response);
    expect(cookie).toMatch(/^session=[^;]+;/);
    expect(cookie).toMatch(/; Max-Age=28800(;|$)/);
    expect(cookie).toMatch(/; Path=\/(;|$)/);
    expect(cookie).toMatch(/; HttpOnly(;|$)/);
    expect(cookie).toMatch(/; Secure(;|$)/);
    expect(cookie).toMatch(/; SameSite=Lax(;|$)/);
  });

  it('stores only the user id in the token', async () => {
    const user = await createUser(db, 'Dan', { email: EMAIL, passwordHash });
    const token = /session=([^;]+)/.exec(setCookie(await login({ email: EMAIL, password: PASSWORD })))?.[1] ?? '';
    const payload = jwt.verify(token, TEST_SECRET) as jwt.JwtPayload;
    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'sub']);
    expect(payload.sub).toBe(user.id);
    expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBe(8 * 60 * 60);
  });

  it('leaves Secure out only when COOKIE_SECURE is false', async () => {
    await createUser(db, 'Dan', { email: EMAIL, passwordHash });
    const cookie = setCookie(await login({ email: EMAIL, password: PASSWORD }, { COOKIE_SECURE: false }));
    expect(cookie).toMatch(/^session=[^;]+;/);
    expect(cookie).not.toContain('Secure');
    expect(cookie).toContain('HttpOnly');
  });

  it('ignores case and surrounding spaces in the email', async () => {
    await createUser(db, 'Dan', { email: EMAIL, passwordHash });
    await login({ email: '  DAN@Example.com ', password: PASSWORD }).expect(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await createUser(db, 'Dan', { email: EMAIL, passwordHash });
    for (const body of [
      { email: EMAIL, password: 'Wrong#2026' },
      { email: EMAIL, password: `${PASSWORD} ` },
      { email: 'nobody@example.com', password: PASSWORD },
    ]) {
      const response = await login(body);
      expect(response.status).toBe(401);
      expect(response.body).toEqual(INVALID_CREDENTIALS);
      expect(setCookie(response)).toBe('');
    }
  });

  it.each([
    ['PENDING', 'ACCOUNT_PENDING'],
    ['DISABLED', 'ACCOUNT_DISABLED'],
  ] as const)('R10: rejects a %s account, but only tells someone who knows the password', async (status, code) => {
    await createUser(db, 'Nok', { email: EMAIL, passwordHash, status });

    const right = await login({ email: EMAIL, password: PASSWORD });
    expect(right.status).toBe(403);
    expect(codeOf(right)).toBe(code);
    expect(setCookie(right)).toBe('');

    const wrong = await login({ email: EMAIL, password: 'Wrong#2026' });
    expect(wrong.status).toBe(401);
    expect(wrong.body).toEqual(INVALID_CREDENTIALS);
  });

  it.each([
    [{}, ['email', 'password']],
    [{ email: 'not-an-email', password: PASSWORD }, ['email']],
    [{ email: EMAIL, password: '' }, ['password']],
    [{ email: EMAIL, password: 'x'.repeat(129) }, ['password']],
    [{ email: EMAIL, password: 123 }, ['password']],
    [{ email: EMAIL, password: PASSWORD, remember: true }, ['remember']],
  ])('answers 400 VALIDATION_ERROR to %j', async (body, fields) => {
    const response = await login(body);
    expect(response.status).toBe(400);
    expect(codeOf(response)).toBe('VALIDATION_ERROR');
    const { details } = (response.body as { error: { details: { field: string }[] } }).error;
    expect(details.map((detail) => detail.field).sort()).toEqual(fields);
  });

  it('answers 400 when there is no body at all', async () => {
    const response = await request(createTestApp(db)).post('/api/auth/login');
    expect(response.status).toBe(400);
    expect(codeOf(response)).toBe('VALIDATION_ERROR');
  });
});

describe('login rate limit', () => {
  const attempt = (app: ReturnType<typeof createTestApp>, ip: string) =>
    request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send({});

  it('allows 10 attempts per minute per IP', async () => {
    const app = createTestApp(db, { TRUST_PROXY: 1 });
    for (let i = 0; i < 10; i++) await attempt(app, '203.0.113.1').expect(400);

    const blocked = await attempt(app, '203.0.113.1');
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again in a minute.' },
    });
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    expect(Number(blocked.headers['retry-after'])).toBeLessThanOrEqual(60);

    await attempt(app, '203.0.113.2').expect(400);
  });

  it('cannot be avoided by sending a made-up X-Forwarded-For', async () => {
    const direct = createTestApp(db, { TRUST_PROXY: 0 });
    for (let i = 0; i < 10; i++) await attempt(direct, `203.0.113.${i}`).expect(400);
    await attempt(direct, '203.0.113.99').expect(429);

    const behindProxy = createTestApp(db, { TRUST_PROXY: 1 });
    for (let i = 0; i < 10; i++) await attempt(behindProxy, `10.0.0.${i}, 203.0.113.1`).expect(400);
    await attempt(behindProxy, '10.0.0.99, 203.0.113.1').expect(429);
  });
});

describe('GET /api/auth/me', () => {
  it('R7: returns the user and the permissions of the role', async () => {
    const recruiter = await createUser(db, 'Rin', { email: 'rin@example.com', role: 'RECRUITER' });
    const response = await me(cookieFor(recruiter));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: { id: recruiter.id, name: 'Rin', email: 'rin@example.com', role: 'RECRUITER' },
      permissions: expect.arrayContaining(['meeting:create', 'user:manage']) as string[],
    });

    const interviewer = await me(cookieFor(await createUser(db, 'Dan')));
    expect((interviewer.body as { permissions: string[] }).permissions).not.toContain('meeting:create');
  });

  it('finds the session among other cookies', async () => {
    const user = await createUser(db);
    await me(`theme=dark; ${cookieFor(user)}; other=session=x`).expect(200);
  });

  it('answers 401 to a missing, broken, expired or forged session', async () => {
    const { id } = await createUser(db);
    const cookies = [
      undefined,
      'session=',
      'session=garbage',
      `session=${jwt.sign({}, TEST_SECRET, { subject: id, expiresIn: -1 })}`,
      `session=${jwt.sign({}, 'another-secret-that-is-long-enough!', { subject: id, expiresIn: '8h' })}`,
      `session=${jwt.sign({}, '', { subject: id, expiresIn: '8h', algorithm: 'none' })}`,
      `session=${jwt.sign({}, TEST_SECRET, { expiresIn: '8h' })}`,
      `session=${jwt.sign({}, TEST_SECRET, { subject: 'not-a-uuid', expiresIn: '8h' })}`,
    ];
    for (const cookie of cookies) {
      const response = await me(cookie);
      expect(response.status, cookie).toBe(401);
      expect(response.body).toEqual(UNAUTHENTICATED);
    }
  });

  it.each(['DISABLED', 'PENDING'] as const)(
    'R10: answers 401 on the next request once the account is %s',
    async (status) => {
      const user = await createUser(db);
      const cookie = cookieFor(user);
      await me(cookie).expect(200);
      await db.user.update({ where: { id: user.id }, data: { status } });
      const response = await me(cookie);
      expect(response.status).toBe(401);
      expect(response.body).toEqual(UNAUTHENTICATED);
    },
  );

  it('answers 401 when the account no longer exists', async () => {
    const user = await createUser(db);
    await db.user.delete({ where: { id: user.id } });
    await me(cookieFor(user)).expect(401);
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the cookie, with or without a session', async () => {
    const user = await createUser(db);
    for (const cookie of [cookieFor(user), 'session=garbage', '']) {
      const response = await request(createTestApp(db)).post('/api/auth/logout').set('Cookie', cookie);
      expect(response.status).toBe(204);
      const cleared = setCookie(response);
      expect(cleared).toMatch(/^session=;/);
      expect(cleared).toContain('Expires=Thu, 01 Jan 1970');
      expect(cleared).toMatch(/; Path=\/(;|$)/);
    }
  });
});
