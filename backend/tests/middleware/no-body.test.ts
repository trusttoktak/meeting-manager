import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../../src/middleware/error-handler.js';
import { noBody } from '../../src/middleware/no-body.js';
import { errorOf, fieldsOf } from '../helpers/http.js';

const app = express();
app.all('/path', noBody(), (_request, response) => {
  response.status(204).end();
});
app.use(errorHandler);

const post = () => request(app).post('/path');

// SPEC section 8: a path that takes no body accepts only no body or `{}`.
describe('noBody', () => {
  it('accepts no body at all, and an empty one', async () => {
    // Without `send()`, a DELETE goes out with neither Content-Length nor Transfer-Encoding, a POST with Content-Length: 0.
    await request(app).delete('/path').expect(204);
    await post().expect(204);
  });

  it.each([
    ['{}', 'application/json', '{}'],
    ['{} with spaces', 'application/json', ' { } '],
    ['an empty JSON body', 'application/json', ''],
    ['an empty form body', 'application/x-www-form-urlencoded', ''],
    ['an empty text body', 'text/plain', ''],
  ])('accepts %s', async (_case, type, body) => {
    await post().set('Content-Type', type).send(body).expect(204);
  });

  it('answers 400 VALIDATION_ERROR that names every field', async () => {
    const response = await post().send({ reason: 'x', note: { text: 'y' } });
    expect(response.status).toBe(400);
    expect(errorOf(response)).toMatchObject({ code: 'VALIDATION_ERROR', message: 'Please check the form.' });
    expect(fieldsOf(response)?.sort()).toEqual(['note', 'reason']);
  });

  it.each([
    ['broken JSON', 'application/json', '{broken'],
    ['JSON null', 'application/json', 'null'],
    ['a JSON string', 'application/json', '"x"'],
    ['a text body', 'text/plain', 'hello'],
    ['{} sent as text', 'text/plain', '{}'],
    ['a form body', 'application/x-www-form-urlencoded', 'reason=x'],
  ])('answers 400 VALIDATION_ERROR with empty details to %s', async (_case, type, body) => {
    const response = await post().set('Content-Type', type).send(body);
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: { code: 'VALIDATION_ERROR', message: 'Please check the form.', details: [] } });
  });

  it('answers 400 VALIDATION_ERROR to a JSON list, even an empty one', async () => {
    for (const body of ['[]', '[{}]']) {
      const response = await post().set('Content-Type', 'application/json').send(body);
      expect(response.status, body).toBe(400);
      expect(errorOf(response).code).toBe('VALIDATION_ERROR');
    }
  });
});
