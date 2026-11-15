import { Router } from 'express';
import { z } from 'zod';
import { Task } from '../models/Task.js';
import { authenticate, type AuthedRequest, validateBody, validateParams } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, paginated, success } from '../utils/apiResponse.js';
import { deleteOwnedOrThrow, getOwnedOrThrow, listOwned } from '../services/crudHelpers.js';
import { logActivity } from '../services/common.js';

const taskSchema = z.object({
  title: z.string().min(1).max(300),
  description: z.string().default(''),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  status: z.enum(['todo', 'in_progress', 'review', 'done', 'cancelled']).default('todo'),
  dueDate: z.coerce.date().optional().nullable(),
  projectId: z.string().optional().nullable(),
  tags: z.array(z.string()).default([]),
  assigneeId: z.string().optional().nullable(),
  subtasks: z
    .array(z.object({ title: z.string(), completed: z.boolean().default(false) }))
    .default([]),
  recurring: z
    .object({
      enabled: z.boolean().default(false),
      frequency: z.enum(['daily', 'weekly', 'monthly', 'none']).default('none'),
    })
    .optional(),
});
const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

export const tasksRouter = Router();
tasksRouter.use(authenticate);

tasksRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const extra: Record<string, unknown> = {};
    if (req.query.status) extra.status = req.query.status;
    if (req.query.priority) extra.priority = req.query.priority;
    if (req.query.projectId) extra.projectId = req.query.projectId;
      const result = await listOwned(
          Task,
          req.user!.id,
          req.query as Record<string, unknown>,
          ['title', 'description', 'tags'],
          extra,
          ['title', 'priority', 'dueDate', 'updatedAt', 'createdAt'],
      );
    return paginated(res, result.items, result);
  }),
);

tasksRouter.get(
  '/:id',
    validateParams(idParamSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const task = await getOwnedOrThrow(Task, req.params.id, req.user!.id);
    return success(res, { task });
  }),
);

tasksRouter.post(
  '/',
  validateBody(taskSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const task = await Task.create({ ...req.body, userId: req.user!.id });
    return created(res, { task });
  }),
);

tasksRouter.patch(
  '/:id',validateParams(idParamSchema),
  validateBody(taskSchema.partial()),
  asyncHandler(async (req: AuthedRequest, res) => {
    const task = await getOwnedOrThrow(Task, req.params.id, req.user!.id);
    const wasDone = task.status === 'done';
    Object.assign(task, req.body);
    if (task.status === 'done' && !wasDone) {
      task.completedAt = new Date();
      await logActivity({
        userId: req.user!.id,
        type: 'task_completed',
        title: `Completed task: ${task.title}`,
        entityType: 'task',
        entityId: task._id,
      });
    }
    await task.save();
    return success(res, { task });
  }),
);

tasksRouter.delete(
  '/:id',validateParams(idParamSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    await deleteOwnedOrThrow(Task, req.params.id, req.user!.id);
    return success(res, { deleted: true });
  }),
);
