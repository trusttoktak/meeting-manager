import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../../src/middleware/error-handler.js';

const app = express();
app.get('/crash', () => {
  throw new Error('password_hash leaked from prisma');
});
app.get('/items/:id', (_request, response) => void response.json({}));
app.post('/items', express.json({ limit: '1kb' }), (request, response) => {
  z.strictObject({ candidate: z.strictObject({ email: z.email('Enter a valid email.') }) }).parse(request.body);
  response.json({});
});
app.use(errorHandler);

const validationError = (details: unknown) => ({
  error: { code: 'VALIDATION_ERROR', message: 'Please check the form.', details },
});

describe('errorHandler', () => {
  it('hides unexpected errors', async () => {
    const response = await request(app).get('/crash');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } });
  });

  it('lists Zod problems with dotted field names', async () => {
    const response = await request(app).post('/items').send({ candidate: { email: 'nope' } });
    expect(response.status).toBe(400);
    expect(response.body).toEqual(validationError([{ field: 'candidate.email', message: 'Enter a valid email.' }]));
  });

  it('names every unknown field', async () => {
    const response = await request(app).post('/items').send({ candidate: { email: 'a@b.co', x: 1 }, y: 2 });
    expect(response.status).toBe(400);
    const { details } = (response.body as { error: { details: { field: string }[] } }).error;
    expect(details.map((detail) => detail.field).sort()).toEqual(['candidate.x', 'y']);
  });

  it.each([
    ['is not valid JSON', '{broken'],
    ['is too large', JSON.stringify({ text: 'x'.repeat(2_000) })],
  ])('answers 400 with empty details when the body %s', async (_case, body) => {
    const response = await request(app).post('/items').set('Content-Type', 'application/json').send(body);
    expect(response.status).toBe(400);
    expect(response.body).toEqual(validationError([]));
  });

  it('treats an id that cannot be decoded as not found', async () => {
    const response = await request(app).get('/items/%E0%A4%A');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Not found.' } });
  });
});
