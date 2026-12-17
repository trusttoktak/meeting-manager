import express from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { authenticate, requirePermission } from '../../src/middleware/auth.js';
import { errorHandler } from '../../src/middleware/error-handler.js';
import { TEST_SECRET, cookieFor, createTestDatabaseClient } from '../helpers/app.js';
import { createUser, resetDatabase } from '../helpers/database.js';

const db = createTestDatabaseClient();

const app = express();
app.use(authenticate(db, TEST_SECRET));
app.post('/meetings', requirePermission('meeting:create'), express.json(), (_request, response) => {
  response.status(201).json({});
});
app.use(errorHandler);

beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

describe('requirePermission', () => {
  it('R7: lets a role with the permission through', async () => {
    const recruiter = await createUser(db, 'Recruiter', { role: 'RECRUITER' });
    await request(app).post('/meetings').set('Cookie', cookieFor(recruiter)).send({}).expect(201);
  });

  it('R7: answers 403 FORBIDDEN to a role without it, even when the body is broken too', async () => {
    const interviewer = await createUser(db, 'Dan', { role: 'INTERVIEWER' });
    const response = await request(app)
      .post('/meetings')
      .set('Cookie', cookieFor(interviewer))
      .set('Content-Type', 'application/json')
      .send('{broken');
    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: { code: 'FORBIDDEN', message: 'You do not have permission to do this.' },
    });
  });

  it('answers 401 before anything else without a session', async () => {
    const response = await request(app).post('/meetings').set('Content-Type', 'application/json').send('{broken');
    expect(response.status).toBe(401);
  });

  it('R7: applies a role change to the next request of the same session', async () => {
    const user = await createUser(db, 'Mia', { role: 'RECRUITER' });
    const cookie = cookieFor(user);
    await request(app).post('/meetings').set('Cookie', cookie).send({}).expect(201);
    await db.user.update({ where: { id: user.id }, data: { role: 'INTERVIEWER' } });
    await request(app).post('/meetings').set('Cookie', cookie).send({}).expect(403);
  });
});
