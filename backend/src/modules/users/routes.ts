import express, { Router, type RequestHandler } from 'express';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { pathId } from '../../lib/params.js';
import { currentUser, requirePermission } from '../../middleware/auth.js';
import { listInterviewersSchema, updateUserSchema } from './schema.js';
import { checkUserId, listInterviewers, listUsers, updateUser } from './service.js';

export function interviewerRoutes(db: PrismaClient): Router {
  const router = Router();

  router.get('/', requirePermission('meeting:create'), async (request, response) => {
    response.json({ data: await listInterviewers(db, listInterviewersSchema.parse(request.query)) });
  });

  return router;
}

export function userRoutes(db: PrismaClient): Router {
  const router = Router();
  router.use(requirePermission('user:manage'));

  // Runs before the body is parsed, because SPEC section 5 puts 404 before 400.
  const userIsKnown: RequestHandler = async (request, _response, next) => {
    await checkUserId(db, pathId(request));
    next();
  };

  router.get('/', async (_request, response) => {
    response.json({ data: await listUsers(db) });
  });

  router.patch('/:id', userIsKnown, express.json(), async (request, response) => {
    const input = updateUserSchema.parse(request.body ?? {});
    response.json(await updateUser(db, currentUser(request), pathId(request), input));
  });

  return router;
}
