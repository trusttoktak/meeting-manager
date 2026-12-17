import { Router } from 'express';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { requirePermission } from '../../middleware/auth.js';
import { listInterviewersSchema } from './schema.js';
import { listInterviewers } from './service.js';

export function interviewerRoutes(db: PrismaClient): Router {
  const router = Router();

  router.get('/', requirePermission('meeting:create'), async (request, response) => {
    response.json({ data: await listInterviewers(db, listInterviewersSchema.parse(request.query)) });
  });

  return router;
}
