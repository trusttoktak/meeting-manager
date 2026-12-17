import express, { Router, type RequestHandler } from 'express';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { pathId } from '../../lib/params.js';
import { currentUser, requirePermission } from '../../middleware/auth.js';
import { noteSchema, outcomeSchema, searchCandidatesSchema, updateCandidateSchema } from './schema.js';
import {
  checkCandidateId,
  getCandidate,
  saveNote,
  searchCandidates,
  setOutcome,
  updateCandidate,
} from './service.js';

export function candidateRoutes(db: PrismaClient): Router {
  const router = Router();

  // Runs before the body is parsed, because SPEC section 5 puts 404 before 400.
  const candidateIsKnown: RequestHandler = async (request, _response, next) => {
    await checkCandidateId(db, pathId(request));
    next();
  };

  router.get('/', requirePermission('candidate:read'), async (request, response) => {
    response.json({ data: await searchCandidates(db, searchCandidatesSchema.parse(request.query)) });
  });

  router.get('/:id', requirePermission('candidate:read'), async (request, response) => {
    response.json(await getCandidate(db, pathId(request)));
  });

  router.patch(
    '/:id',
    requirePermission('candidate:update'),
    candidateIsKnown,
    express.json(),
    async (request, response) => {
      const input = updateCandidateSchema.parse(request.body ?? {});
      response.json(await updateCandidate(db, pathId(request), input));
    },
  );

  router.put(
    '/:id/notes',
    requirePermission('candidate:update-notes'),
    candidateIsKnown,
    express.json(),
    async (request, response) => {
      const input = noteSchema.parse(request.body ?? {});
      response.json(await saveNote(db, currentUser(request), pathId(request), input));
    },
  );

  router.put(
    '/:id/outcome',
    requirePermission('candidate:update-outcome'),
    candidateIsKnown,
    express.json(),
    async (request, response) => {
      const input = outcomeSchema.parse(request.body ?? {});
      response.json(await setOutcome(db, pathId(request), input));
    },
  );

  return router;
}
