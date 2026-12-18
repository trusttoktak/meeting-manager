import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { AppConfig } from '../../../src/app.js';
import { hashPassword } from '../../../src/lib/password.js';
import { TEST_SECRET, cookieFor, createTestApp, createTestDatabaseClient } from '../../helpers/app.js';
import { createUser, duringUncommitted, resetDatabase } from '../../helpers/database.js';
import { errorOf, fieldsOf } from '../../helpers/http.js';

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
const register = (body: object) => request(createTestApp(db)).post('/api/auth/register').send(body);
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

describe('POST /api/auth/register', () => {
  const INPUT = { name: 'Nok', email: 'nok@example.com', password: PASSWORD };

  it('creates a pending interviewer without starting a session', async () => {
    const response = await register(INPUT);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ status: 'PENDING' });
    expect(setCookie(response)).toBe('');

    const users = await db.user.findMany();
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({ name: 'Nok', email: 'nok@example.com', role: 'INTERVIEWER', status: 'PENDING' });
  });

  it('stores the password as an Argon2id hash, and it works once the account is approved', async () => {
    await register(INPUT).expect(201);
    const { id, passwordHash: stored } = await db.user.findFirstOrThrow();
    expect(stored).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);

    expect(codeOf(await login({ email: INPUT.email, password: PASSWORD }).expect(403))).toBe('ACCOUNT_PENDING');
    await db.user.update({ where: { id }, data: { status: 'ACTIVE' } });
    await login({ email: INPUT.email, password: PASSWORD }).expect(200);
    await login({ email: INPUT.email, password: PASSWORD.toLowerCase() }).expect(401);
  });

  it('trims the name and the email, and stores the email in lower case', async () => {
    await register({ ...INPUT, name: '  Nok  ', email: ' NOK@Example.com ' }).expect(201);
    expect(await db.user.findFirst()).toMatchObject({ name: 'Nok', email: 'nok@example.com' });
  });

  it.each([
    ['nothing', {}, ['email', 'name', 'password']],
    ['an empty name', { ...INPUT, name: '   ' }, ['name']],
    ['a name of 101 characters', { ...INPUT, name: 'x'.repeat(101) }, ['name']],
    ['a broken email', { ...INPUT, email: 'nok@' }, ['email']],
    ['an email of 255 characters', { ...INPUT, email: `${'x'.repeat(243)}@example.com` }, ['email']],
    ['a role', { ...INPUT, role: 'RECRUITER' }, ['role']],
    ['a status', { ...INPUT, status: 'ACTIVE' }, ['status']],
    ['the confirmed password', { ...INPUT, confirmPassword: PASSWORD }, ['confirmPassword']],
  ])('answers 400 to %s', async (_case, body, fields) => {
    const response = await register(body);
    expect(response.status).toBe(400);
    expect(codeOf(response)).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)?.sort()).toEqual(fields);
    expect(await db.user.count()).toBe(0);
  });

  it.each([
    ['7 characters', 'Abcd#12'],
    ['17 characters', 'Interview#2026abc'],
    ['no upper case letter', 'interview#2026'],
    ['no lower case letter', 'INTERVIEW#2026'],
    ['no number', 'Interview#Room'],
    ['no symbol', 'Interview2026'],
    ['a symbol outside the list', 'Interview#2026+'],
    ['a space', 'Interview #2026'],
    ['a space at the end, which is never trimmed', 'Interview#2026 '],
    ['a line break at the end', 'Interview#2026\n'],
    ['Thai letters', 'Interview#2026ก'],
    ['a number instead of text', 12345678],
  ])('rejects a password with %s', async (_case, password) => {
    const response = await register({ ...INPUT, password });
    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['password']);
    expect(await db.user.count()).toBe(0);
  });

  it.each(['Abcdef#1', 'Interview#2026ab', 'aZ9!@#$%^&*_-.?'])('accepts the password %s', async (password) => {
    await register({ ...INPUT, password }).expect(201);
  });

  it.each(['Password1!', 'pASSWORD1!', 'P@ssw0rd', 'P@ssw0rd123', 'Pa$$word1', 'Password!1', 'Qwerty123!'])(
    'rejects the common password %s, whatever its case',
    async (password) => {
      const response = await register({ ...INPUT, password });
      expect(response.status).toBe(400);
      expect(errorOf(response).details).toEqual([
        { field: 'password', message: 'This password is too easy to guess' },
      ]);
    },
  );

  it('only compares the whole password with the common ones', async () => {
    await register({ ...INPUT, password: 'xPassword1!' }).expect(201);
  });

  it('answers 409 EMAIL_TAKEN whatever the case of the email or the status of the account', async () => {
    const existing = await createUser(db, 'Old Nok', { email: INPUT.email, status: 'DISABLED' });
    const response = await register({ ...INPUT, email: 'NOK@example.com' });
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: { code: 'EMAIL_TAKEN', message: 'This email already has an account.' } });
    expect(await db.user.findMany()).toEqual([existing]);
  });

  it('reports a broken field before a taken email', async () => {
    await createUser(db, 'Nok', { email: INPUT.email });
    await register({ ...INPUT, password: 'short' }).expect(400);
  });

  it('answers 409 to the second of two simultaneous requests', async () => {
    const response = await duringUncommitted(
      db,
      (tx) => tx.user.create({ data: { name: 'First', email: INPUT.email, passwordHash } }),
      () => register(INPUT),
    );
    expect(response.status).toBe(409);
    expect(codeOf(response)).toBe('EMAIL_TAKEN');
    expect(await db.user.findMany({ select: { name: true } })).toEqual([{ name: 'First' }]);
  });
});

describe.each(['login', 'register'])('%s rate limit', (endpoint) => {
  const attempt = (app: ReturnType<typeof createTestApp>, ip: string) =>
    request(app).post(`/api/auth/${endpoint}`).set('X-Forwarded-For', ip).send({});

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

it('counts login and register separately, and checks the limit before the body', async () => {
  const app = createTestApp(db);
  for (let i = 0; i < 10; i++) await request(app).post('/api/auth/login').send({}).expect(400);
  await request(app).post('/api/auth/login').send({}).expect(429);

  const broken = () => request(app).post('/api/auth/register').type('json').send('{');
  for (let i = 0; i < 10; i++) await broken().expect(400);
  expect(codeOf(await broken().expect(429))).toBe('RATE_LIMITED');
});

describe('GET /api/auth/me', () => {
  const NO_SESSION = { user: null, permissions: [] };
  const userOf = (response: request.Response) => (response.body as { user: { id: string } | null }).user;

  /** A missing, broken, expired or forged session of the user with this id. */
  const brokenSessions = (id: string) => [
    undefined,
    'session=',
    'session=garbage',
    `session=${jwt.sign({}, TEST_SECRET, { subject: id, expiresIn: -1 })}`,
    `session=${jwt.sign({}, 'another-secret-that-is-long-enough!', { subject: id, expiresIn: '8h' })}`,
    `session=${jwt.sign({}, '', { subject: id, expiresIn: '8h', algorithm: 'none' })}`,
    `session=${jwt.sign({}, TEST_SECRET, { expiresIn: '8h' })}`,
    `session=${jwt.sign({}, TEST_SECRET, { subject: 'not-a-uuid', expiresIn: '8h' })}`,
  ];

  it('R7: returns the user and the permissions of the role', async () => {
    const recruiter = await createUser(db, 'Rin', { email: 'rin@example.com', role: 'RECRUITER' });
    const response = await me(cookieFor(recruiter));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: { id: recruiter.id, name: 'Rin', email: 'rin@example.com', role: 'RECRUITER' },
      permissions: expect.arrayContaining(['meeting:create', 'user:manage']) as string[],
    });

    const dan = await createUser(db, 'Dan');
    const interviewer = await me(cookieFor(dan));
    expect(userOf(interviewer)?.id).toBe(dan.id);
    const { permissions } = interviewer.body as { permissions: string[] };
    expect(permissions).toContain('feedback:create');
    expect(permissions).not.toContain('meeting:create');
  });

  it('R7: shows a new role on the next request of the same session', async () => {
    const user = await createUser(db, 'Mia', { role: 'RECRUITER' });
    const cookie = cookieFor(user);
    const permissionsOf = (response: request.Response) => (response.body as { permissions: string[] }).permissions;
    expect(permissionsOf(await me(cookie))).toContain('meeting:create');

    await db.user.update({ where: { id: user.id }, data: { role: 'INTERVIEWER' } });
    const response = await me(cookie);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ user: { id: user.id, role: 'INTERVIEWER' } });
    expect(permissionsOf(response)).toContain('feedback:create');
    expect(permissionsOf(response)).not.toContain('meeting:create');
  });

  it('finds the session among other cookies', async () => {
    const user = await createUser(db);
    const response = await me(`theme=dark; ${cookieFor(user)}; other=session=x`);
    expect(response.status).toBe(200);
    expect(userOf(response)?.id).toBe(user.id);
  });

  it('answers 200 with no user to a missing, broken, expired or forged session, and leaves the cookie alone', async () => {
    const { id } = await createUser(db);
    for (const cookie of brokenSessions(id)) {
      const response = await me(cookie);
      expect(response.status, cookie).toBe(200);
      expect(response.body, cookie).toEqual(NO_SESSION);
      expect(response.headers['set-cookie'], cookie).toBeUndefined();
    }
  });

  it('leaves every other path at 401 for the same sessions, including paths that do not exist', async () => {
    const { id } = await createUser(db);
    const app = createTestApp(db);
    const calls = [
      ['get', '/api/meetings'],
      ['post', '/api/auth/me'],
      ['get', '/api/auth/nope'],
      ['get', '/api/nope'],
    ] as const;
    for (const cookie of brokenSessions(id)) {
      for (const [method, path] of calls) {
        const call = request(app)[method](path);
        const response = await (cookie === undefined ? call : call.set('Cookie', cookie));
        expect(response.status, `${method} ${path} ${cookie}`).toBe(401);
        expect(response.body).toEqual(UNAUTHENTICATED);
      }
    }
  });

  it.each(['DISABLED', 'PENDING'] as const)(
    'R10: answers 200 with no user on the next request once the account is %s, and 401 everywhere else',
    async (status) => {
      const user = await createUser(db);
      const cookie = cookieFor(user);
      expect(userOf(await me(cookie))?.id).toBe(user.id);
      await db.user.update({ where: { id: user.id }, data: { status } });
      const response = await me(cookie);
      expect(response.status).toBe(200);
      expect(response.body).toEqual(NO_SESSION);
      await request(createTestApp(db)).get('/api/meetings').set('Cookie', cookie).expect(401);
    },
  );

  it('answers 200 with no user when the account no longer exists', async () => {
    const user = await createUser(db);
    await db.user.delete({ where: { id: user.id } });
    const response = await me(cookieFor(user));
    expect(response.status).toBe(200);
    expect(response.body).toEqual(NO_SESSION);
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

  it('takes no body: {} logs out, and any field answers 400 like an unknown field anywhere else', async () => {
    const user = await createUser(db);
    const logout = (cookie: string) => request(createTestApp(db)).post('/api/auth/logout').set('Cookie', cookie);
    const unknownField = errorOf(await login({ email: EMAIL, password: PASSWORD, reason: 'x' }).expect(400));

    for (const cookie of [cookieFor(user), '']) {
      const response = await logout(cookie).send({ reason: 'x' });
      expect(response.status, cookie).toBe(400);
      expect(errorOf(response)).toEqual(unknownField);
      expect(response.headers['set-cookie']).toBeUndefined();

      const empty = await logout(cookie).send({});
      expect(empty.status).toBe(204);
      expect(setCookie(empty)).toMatch(/^session=;/);
    }
  });
});
