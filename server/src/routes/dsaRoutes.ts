import { Router } from 'express';
import { z } from 'zod';
import { DSA_TOPICS, DSAProblem, Revision } from '../models/DSA.js';
import { authenticate, type AuthedRequest, validateBody, validateParams } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, paginated, success } from '../utils/apiResponse.js';
import { deleteOwnedOrThrow, getOwnedOrThrow, listOwned } from '../services/crudHelpers.js';
import { logActivity, nextRevisionSchedule, unlockAchievement } from '../services/common.js';
import { Errors } from '../utils/errors.js';
import { User } from '../models/User.js';

const problemSchema = z.object({
  title: z.string().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  topic: z.enum(DSA_TOPICS as unknown as [string, ...string[]]),
  platform: z.enum(['leetcode', 'gfg', 'hackerrank', 'codeforces', 'atcoder', 'other']).default('leetcode'),
  url: z.string().default(''),
  timeTakenMinutes: z.number().min(0).default(0),
  attempts: z.number().min(1).default(1),
  notes: z.string().default(''),
  solution: z.string().default(''),
  status: z.enum(['todo', 'attempted', 'solved', 'revising']).default('solved'),
  revisionStatus: z.enum(['new', 'learning', 'reviewing', 'mastered']).default('new'),
});
const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

const revisionIdParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

export const dsaRouter = Router();
dsaRouter.use(authenticate);

dsaRouter.get(
  '/topics',
  asyncHandler(async (_req, res) => success(res, { topics: DSA_TOPICS })),
);

dsaRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const extra: Record<string, unknown> = {};
    if (req.query.difficulty) extra.difficulty = req.query.difficulty;
    if (req.query.topic) extra.topic = req.query.topic;
    if (req.query.status) extra.status = req.query.status;
      const result = await listOwned(
          DSAProblem,
          req.user!.id,
          req.query as Record<string, unknown>,
          ['title', 'notes', 'topic'],
          extra,
          ['title', 'difficulty', 'updatedAt', 'createdAt'],
      );
    return paginated(res, result.items, result);
  }),
);

dsaRouter.get(
  '/stats',
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const problems = await DSAProblem.find({ userId, status: 'solved' }).lean();
    const byDifficulty = { easy: 0, medium: 0, hard: 0 };
    const byTopic: Record<string, number> = {};
    for (const p of problems) {
      byDifficulty[p.difficulty as keyof typeof byDifficulty] += 1;
      byTopic[p.topic] = (byTopic[p.topic] || 0) + 1;
    }

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const monthAgo = new Date(now.getTime() - 30 * 86400000);
    const weekly = problems.filter((p) => p.solvedAt && p.solvedAt >= weekAgo).length;
    const monthly = problems.filter((p) => p.solvedAt && p.solvedAt >= monthAgo).length;
    const user = await User.findById(userId).select('codingStreak');

    return success(res, {
      totalSolved: problems.length,
      byDifficulty,
      byTopic,
      weekly,
      monthly,
      streak: user?.codingStreak || 0,
    });
  }),
);

dsaRouter.get(
  '/revisions/today',
  asyncHandler(async (req: AuthedRequest, res) => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const revisions = await Revision.find({
      userId: req.user!.id,
      nextReviewAt: { $lte: end },
    })
      .sort({ nextReviewAt: 1 })
      .lean();
    return success(res, { revisions });
  }),
);

dsaRouter.post(
  '/',
  validateBody(problemSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const problem = await DSAProblem.create({
      ...req.body,
      userId: req.user!.id,
      solvedAt: req.body.status === 'solved' ? new Date() : undefined,
    });

    if (problem.status === 'solved') {
      await Revision.create({
        userId: req.user!.id,
        resourceType: 'dsa',
        resourceId: problem._id,
        title: problem.title,
        nextReviewAt: new Date(Date.now() + 86400000),
        intervalDays: 1,
        easeFactor: 2.5,
        repetitions: 0,
      });
      await logActivity({
        userId: req.user!.id,
        type: 'dsa_solved',
        title: `Solved: ${problem.title}`,
        entityType: 'dsa',
        entityId: problem._id,
      });

      const user = await User.findById(req.user!.id);
      if (user) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const last = user.lastCodingDate ? new Date(user.lastCodingDate) : null;
        if (last) last.setHours(0, 0, 0, 0);
        if (!last || last.getTime() < today.getTime() - 86400000) {
          user.codingStreak = 1;
        } else if (last.getTime() === today.getTime() - 86400000) {
          user.codingStreak += 1;
        }
        user.lastCodingDate = new Date();
        user.longestStreak = Math.max(user.longestStreak, user.codingStreak);
        await user.save();
        if (user.codingStreak >= 7) await unlockAchievement(req.user!.id, 'streak_7');
        if (user.codingStreak >= 30) await unlockAchievement(req.user!.id, 'streak_30');
      }

      const solved = await DSAProblem.countDocuments({ userId: req.user!.id, status: 'solved' });
      if (solved >= 100) await unlockAchievement(req.user!.id, 'dsa_100');
      if (solved >= 500) await unlockAchievement(req.user!.id, 'dsa_500');
    }

    return created(res, { problem });
  }),
);

dsaRouter.patch(
    '/:id',
    validateParams(idParamSchema),
    validateBody(problemSchema.partial()),
  asyncHandler(async (req: AuthedRequest, res) => {
    const problem = await getOwnedOrThrow(DSAProblem, req.params.id, req.user!.id);
    Object.assign(problem, req.body);
    await problem.save();
    return success(res, { problem });
  }),
);

dsaRouter.post(
    '/revisions/:id/rate',
    validateParams(revisionIdParamSchema),
    validateBody(z.object({ rating: z.enum(['easy', 'good', 'difficult', 'need_revision']) })),
  asyncHandler(async (req: AuthedRequest, res) => {
    const revision = await Revision.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!revision) throw Errors.notFound('Revision not found');
    const next = nextRevisionSchedule(req.body.rating, {
      intervalDays: revision.intervalDays,
      easeFactor: revision.easeFactor,
      repetitions: revision.repetitions,
    });
    Object.assign(revision, next, { lastRating: req.body.rating });
    await revision.save();
    return success(res, { revision });
  }),
);

dsaRouter.delete(
    '/:id',
    validateParams(idParamSchema), asyncHandler(async (req: AuthedRequest, res) => {
    await deleteOwnedOrThrow(DSAProblem, req.params.id, req.user!.id);
    await Revision.deleteMany({ resourceId: req.params.id, userId: req.user!.id });
    return success(res, { deleted: true });
  }),
);
