import express, { Router, type RequestHandler } from 'express';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { pathId } from '../../lib/params.js';
import { currentUser, requirePermission } from '../../middleware/auth.js';
import { noBody } from '../../middleware/no-body.js';
import { calendarSchema, createMeetingSchema, feedbackSchema, listMeetingsSchema, updateMeetingSchema } from './schema.js';
import {
  addFeedback,
  cancelMeeting,
  checkMayGiveFeedback,
  checkMeetingExists,
  createMeeting,
  deleteMeeting,
  getCalendarFile,
  getMeeting,
  listActivity,
  listCalendarMeetings,
  listMeetings,
  updateMeeting,
} from './service.js';

export function meetingRoutes(db: PrismaClient): Router {
  const router = Router();

  // These run before the body is parsed, because SPEC section 5 puts 404 and 403 before 400.
  const meetingExists: RequestHandler = async (request, _response, next) => {
    await checkMeetingExists(db, pathId(request));
    next();
  };
  const mayGiveFeedback: RequestHandler = async (request, _response, next) => {
    await checkMayGiveFeedback(db, currentUser(request), pathId(request));
    next();
  };

  router.get('/', requirePermission('meeting:read'), async (request, response) => {
    response.json(await listMeetings(db, currentUser(request), listMeetingsSchema.parse(request.query)));
  });

  router.post('/', requirePermission('meeting:create'), express.json(), async (request, response) => {
    const input = createMeetingSchema.parse(request.body ?? {});
    response.status(201).json(await createMeeting(db, currentUser(request), input));
  });

  router.get('/:id', requirePermission('meeting:read'), async (request, response) => {
    response.json(await getMeeting(db, pathId(request)));
  });

  router.get('/:id/activity', requirePermission('meeting:read'), async (request, response) => {
    response.json({ data: await listActivity(db, pathId(request)) });
  });

  router.get('/:id/ics', requirePermission('meeting:read'), async (request, response) => {
    const file = await getCalendarFile(db, pathId(request));
    response.type('text/calendar').set('Content-Disposition', 'attachment; filename="meeting.ics"').send(file);
  });

  router.patch(
    '/:id',
    requirePermission('meeting:update'),
    meetingExists,
    express.json(),
    async (request, response) => {
      const input = updateMeetingSchema.parse(request.body ?? {});
      response.json(await updateMeeting(db, currentUser(request), pathId(request), input));
    },
  );

  router.post('/:id/cancel', requirePermission('meeting:cancel'), meetingExists, noBody(), async (request, response) => {
    response.json(await cancelMeeting(db, currentUser(request), pathId(request)));
  });

  router.delete('/:id', requirePermission('meeting:delete'), meetingExists, noBody(), async (request, response) => {
    await deleteMeeting(db, pathId(request));
    response.status(204).end();
  });

  router.post(
    '/:id/feedback',
    requirePermission('feedback:create'),
    meetingExists,
    mayGiveFeedback,
    express.json(),
    async (request, response) => {
      const input = feedbackSchema.parse(request.body ?? {});
      response.status(201).json(await addFeedback(db, currentUser(request), pathId(request), input));
    },
  );

  return router;
}

export function calendarRoutes(db: PrismaClient): Router {
  const router = Router();
  router.get('/', requirePermission('meeting:read'), async (request, response) => {
    response.json({ data: await listCalendarMeetings(db, currentUser(request), calendarSchema.parse(request.query)) });
  });
  return router;
}
