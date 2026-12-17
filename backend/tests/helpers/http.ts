import type { Response } from 'supertest';

interface ErrorBody {
  error: { code: string; message: string; details?: { field: string; message: string }[]; candidate?: unknown };
}

export const errorOf = (response: Response) => (response.body as ErrorBody).error;
export const fieldsOf = (response: Response) => errorOf(response).details?.map((detail) => detail.field);
