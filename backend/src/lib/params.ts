import type { Request } from 'express';
import { z } from 'zod';
import { notFound } from './errors.js';

/** In lower case, like the ids in the database, so that comparing two ids is safe. */
const idSchema = z.guid().toLowerCase();

/** The `:id` of the path. A malformed id is simply an id that does not exist. */
export function pathId(request: Request): string {
  const id = idSchema.safeParse(request.params.id);
  if (!id.success) throw notFound();
  return id.data;
}
