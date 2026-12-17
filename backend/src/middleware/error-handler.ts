import type { ErrorRequestHandler } from 'express';
import { z } from 'zod';
import { AppError, notFound, validationError, type ErrorDetail } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

/** The one place that turns errors into responses. Anything unexpected becomes a plain 500. */
// Express recognises an error handler by its four parameters, so `_next` has to stay.
export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  const { status, code, message, details, candidate, cause } = toAppError(error);
  if (status >= 500) logger.error({ err: cause ?? error }, 'Request failed');
  response.status(status).json({ error: { code, message, details, candidate } });
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof z.ZodError) return validationError(error.issues.flatMap(toDetails));
  // Express could not decode the URL, for example `/meetings/%E0%A4%A`
  if (error instanceof URIError) return notFound();
  if (isBodyError(error)) return validationError([]);
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong.', { cause: error });
}

function toDetails(issue: z.core.$ZodIssue): ErrorDetail[] {
  // A problem inside a list belongs to the whole field, so `interviewerIds.0` becomes `interviewerIds`.
  const path = issue.path.filter((key) => typeof key !== 'number');
  if (issue.code === 'unrecognized_keys') {
    return issue.keys.map((key) => ({ field: [...path, key].join('.'), message: 'This field is not allowed.' }));
  }
  return [{ field: path.join('.'), message: issue.message }];
}

/** Errors from `express.json()`: broken JSON, a body that is too large, or an unknown charset. */
function isBodyError(error: unknown): boolean {
  return (
    error instanceof Error &&
    'type' in error &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
  );
}
