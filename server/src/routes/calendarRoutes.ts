import { Router } from 'express';
import { z } from 'zod';
import { CalendarEvent } from '../models/CalendarEvent.js';
import {
    authenticate,
    type AuthedRequest,
    validateBody,
    validateParams,
} from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, success } from '../utils/apiResponse.js';
import { deleteOwnedOrThrow, getOwnedOrThrow } from '../services/crudHelpers.js';

const eventSchema = z.object({
  title: z.string().min(1),
  description: z.string().default(''),
  type: z
    .enum([
      'assignment',
      'exam',
      'project_deadline',
      'task',
      'dsa_revision',
      'contest',
      'hackathon',
      'personal',
    ])
    .default('personal'),
  startAt: z.coerce.date(),
  endAt: z.coerce.date().optional(),
  allDay: z.boolean().default(false),
  reminderAt: z.coerce.date().optional(),
  relatedId: z.string().optional(),
  color: z.string().default('#3b82f6'),
});
const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

export const calendarRouter = Router();
calendarRouter.use(authenticate);

calendarRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const from = req.query.from ? new Date(String(req.query.from)) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const to = req.query.to
      ? new Date(String(req.query.to))
      : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59);
    const events = await CalendarEvent.find({
      userId: req.user!.id,
      startAt: { $lte: to },
      $or: [{ endAt: { $gte: from } }, { endAt: null }, { endAt: { $exists: false } }],
    })
      .sort({ startAt: 1 })
      .lean();
    return success(res, { events });
  }),
);

calendarRouter.patch(
    '/:id',
    validateParams(idParamSchema),
    validateBody(eventSchema.partial()),
  asyncHandler(async (req: AuthedRequest, res) => {
    const event = await CalendarEvent.create({ ...req.body, userId: req.user!.id });
    return created(res, { event });
  }),
);

calendarRouter.delete(
    '/:id',
    validateParams(idParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    const event = await getOwnedOrThrow(CalendarEvent, req.params.id, req.user!.id);
    Object.assign(event, req.body);
    await event.save();
    return success(res, { event });
  }),
);

calendarRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await deleteOwnedOrThrow(CalendarEvent, req.params.id, req.user!.id);
    return success(res, { deleted: true });
  }),
);
