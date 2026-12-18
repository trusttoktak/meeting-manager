import express, { type RequestHandler } from 'express';
import { z } from 'zod';
import { validationError } from '../lib/errors.js';

const emptySchema = z.strictObject({});

/**
 * For a path that takes no body, which accepts only no body or `{}` (SPEC section 8).
 * A field answers 400 like an unknown field anywhere else. A body that is not JSON answers 400 with empty details.
 * Put it after the checks that SPEC section 5 places before 400.
 */
export function noBody(): RequestHandler {
  const parseJson = express.json();
  // Reads what `express.json()` left, so that a body of another type is seen and refused.
  const readOtherBody = express.raw({ type: () => true });

  return (request, response, next) => {
    parseJson(request, response, (jsonError?: unknown) => {
      if (jsonError) return next(jsonError);
      readOtherBody(request, response, (rawError?: unknown) => {
        if (rawError) return next(rawError);
        const body: unknown = request.body;
        try {
          if (Buffer.isBuffer(body)) {
            if (body.length > 0) throw validationError([]);
          } else {
            emptySchema.parse(body ?? {});
          }
        } catch (error) {
          return next(error);
        }
        next();
      });
    });
  };
}
