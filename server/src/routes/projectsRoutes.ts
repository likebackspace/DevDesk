import { Router } from 'express';
import { z } from 'zod';
import { Milestone, Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { Comment } from '../models/Activity.js';
import { authenticate, type AuthedRequest, validateBody,validateParams } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, paginated, success } from '../utils/apiResponse.js';
import { deleteOwnedOrThrow, getOwnedOrThrow, listOwned } from '../services/crudHelpers.js';
import { logActivity, unlockAchievement } from '../services/common.js';
import { Errors } from '../utils/errors.js';

const projectSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(5000).default(''),
  techStack: z.array(z.string()).default([]),
  githubRepo: z.string().default(''),
  liveUrl: z.string().default(''),
  status: z.enum(['idea', 'planning', 'in_progress', 'paused', 'completed', 'archived']).default('idea'),
  startDate: z.coerce.date().optional(),
  deadline: z.coerce.date().optional(),
  progress: z.number().min(0).max(100).optional(),
  visibility: z.enum(['private', 'public']).default('private'),
  featured: z.boolean().optional(),
});
const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

const milestoneIdParamSchema = z.object({
    milestoneId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

export const projectsRouter = Router();
projectsRouter.use(authenticate);

projectsRouter.get(
    '/:id',
    validateParams(idParamSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const extra: Record<string, unknown> = {};
    if (req.query.status) extra.status = req.query.status;
      const result = await listOwned(
          Project,
          req.user!.id,
          req.query as Record<string, unknown>,
          ['name', 'description', 'techStack'],
          extra,
          ['name', 'status', 'updatedAt', 'createdAt'],
      );
    return paginated(res, result.items, result);
  }),
);

projectsRouter.get(
  '/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    const project = await getOwnedOrThrow(Project, req.params.id, req.user!.id);
    const [milestones, tasks, comments] = await Promise.all([
      Milestone.find({ projectId: project._id }).sort({ dueDate: 1 }),
      Task.find({ projectId: project._id, userId: req.user!.id }).sort({ updatedAt: -1 }),
      Comment.find({ entityType: 'project', entityId: project._id }).sort({ createdAt: -1 }).limit(50),
    ]);
    return success(res, { project, milestones, tasks, comments });
  }),
);

projectsRouter.post(
  '/',
  validateBody(projectSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const project = await Project.create({
      ...req.body,
      userId: req.user!.id,
      members: [{ userId: req.user!.id, role: 'owner' }],
    });
    await logActivity({
      userId: req.user!.id,
      type: 'project_created',
      title: `Created project: ${project.name}`,
      entityType: 'project',
      entityId: project._id,
    });
    const count = await Project.countDocuments({ userId: req.user!.id });
    if (count === 1) await unlockAchievement(req.user!.id, 'first_project');
    if (count >= 10) await unlockAchievement(req.user!.id, 'ten_projects');
    return created(res, { project });
  }),
);

projectsRouter.patch(
    '/:id',
    validateParams(idParamSchema),
    validateBody(projectSchema.partial()),
  asyncHandler(async (req: AuthedRequest, res) => {
    const project = await getOwnedOrThrow(Project, req.params.id, req.user!.id);
    Object.assign(project, req.body);
    await project.save();
    return success(res, { project });
  }),
);

projectsRouter.delete(
    '/:id',
    validateParams(idParamSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    await deleteOwnedOrThrow(Project, req.params.id, req.user!.id);
    await Milestone.deleteMany({ projectId: req.params.id, userId: req.user!.id });
    return success(res, { deleted: true });
  }),
);

projectsRouter.post(
  '/:id/milestones',
    validateParams(idParamSchema),
  validateBody(
    z.object({
      title: z.string().min(1),
      description: z.string().default(''),
      dueDate: z.coerce.date().optional(),
    }),
  ),
  asyncHandler(async (req: AuthedRequest, res) => {
    await getOwnedOrThrow(Project, req.params.id, req.user!.id);
    const milestone = await Milestone.create({
      ...req.body,
      projectId: req.params.id,
      userId: req.user!.id,
    });
    return created(res, { milestone });
  }),
);

projectsRouter.post(
    '/:id/comments',
    validateParams(idParamSchema),
    validateBody(z.object({ body: z.string().min(1).max(5000) })),
  validateBody(z.object({ body: z.string().min(1).max(5000) })),
  asyncHandler(async (req: AuthedRequest, res) => {
    await getOwnedOrThrow(Project, req.params.id, req.user!.id);
    const comment = await Comment.create({
      userId: req.user!.id,
      entityType: 'project',
      entityId: req.params.id,
      body: req.body.body,
    });
    // realtime emit happens in socket layer via room broadcast helper if connected
    return created(res, { comment });
  }),
);

projectsRouter.patch(
  '/milestones/:milestoneId',
    validateParams(milestoneIdParamSchema),
  validateBody(
    z.object({
      title: z.string().optional(),
      description: z.string().optional(),
      dueDate: z.coerce.date().optional(),
      completed: z.boolean().optional(),
    }),
  ),
  asyncHandler(async (req: AuthedRequest, res) => {
    const milestone = await Milestone.findOne({ _id: req.params.milestoneId, userId: req.user!.id });
    if (!milestone) throw Errors.notFound('Milestone not found');
    Object.assign(milestone, req.body);
    if (req.body.completed) milestone.completedAt = new Date();
    await milestone.save();
    return success(res, { milestone });
  }),
);
