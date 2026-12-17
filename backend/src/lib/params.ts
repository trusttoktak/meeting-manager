import type { Request } from 'express';
import { z } from 'zod';
import { notFound } from './errors.js';

const idSchema = z.guid();

/** The `:id` of the path. A malformed id is simply an id that does not exist. */
export function pathId(request: Request): string {
  const id = idSchema.safeParse(request.params.id);
  if (!id.success) throw notFound();
  return id.data;
}
