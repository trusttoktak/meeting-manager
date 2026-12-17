import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../src/seed.js';
import { createTestApp, createTestDatabaseClient } from './helpers/app.js';
import { createUser, resetDatabase } from './helpers/database.js';

const db = createTestDatabaseClient();
const PASSWORD = 'Interview#2026';

beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

const accounts = () =>
  db.user.findMany({ select: { name: true, email: true, role: true, status: true }, orderBy: { email: 'asc' } });
const login = (email: string, password = PASSWORD) =>
  request(createTestApp(db)).post('/api/auth/login').send({ email, password });

const DEMO_ACCOUNTS = [
  { name: 'Dan', email: 'dan@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  { name: 'Mia', email: 'mia@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  { name: 'Nok', email: 'nok@example.com', role: 'INTERVIEWER', status: 'PENDING' },
  { name: 'Ploy', email: 'ploy@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  { name: 'Demo Recruiter', email: 'recruiter@example.com', role: 'RECRUITER', status: 'ACTIVE' },
];

describe('seedDatabase: demo accounts', () => {
  it('creates the five accounts, which can log in', async () => {
    await seedDatabase(db, PASSWORD);
    expect(await accounts()).toEqual(DEMO_ACCOUNTS);
    await login('recruiter@example.com').expect(200);
    await login('dan@example.com').expect(200);
    await login('nok@example.com').expect(403);
  });

  it('restores role, status and password when it runs again, without adding accounts', async () => {
    await seedDatabase(db, PASSWORD);
    const before = await db.user.findUniqueOrThrow({ where: { email: 'recruiter@example.com' } });
    await db.user.updateMany({ data: { role: 'INTERVIEWER', status: 'DISABLED', passwordHash: 'broken' } });

    await seedDatabase(db, PASSWORD);

    expect(await accounts()).toEqual(DEMO_ACCOUNTS);
    const response = await login('recruiter@example.com').expect(200);
    expect((response.body as { user: { id: string } }).user.id).toBe(before.id);
  });

  it('does not touch other accounts', async () => {
    const other = await createUser(db, 'Someone', { status: 'DISABLED', role: 'RECRUITER' });
    await seedDatabase(db, PASSWORD);
    expect(await db.user.findUniqueOrThrow({ where: { id: other.id } })).toEqual(other);
  });
});
