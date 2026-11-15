import { Router } from 'express';
import { Note } from '../models/Note.js';
import { Snippet } from '../models/Snippet.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { DSAProblem } from '../models/DSA.js';
import { Bookmark } from '../models/Bookmark.js';
import { CodingSession, Activity } from '../models/Activity.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import { User } from '../models/User.js';
import { Notification, Achievement, UserAchievement } from '../models/Notification.js';
import { authenticate, type AuthedRequest, requireRole, validateBody, validateParams } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, paginated, success } from '../utils/apiResponse.js';
import { z } from 'zod';
import { Errors } from '../utils/errors.js';
import { getDatabaseStatus } from '../config/database.js';
import { env } from '../config/env.js';
import { buildRoadmapForGoal, logAudit } from '../services/common.js';
import { FileAsset } from '../models/Activity.js';
import multer from 'multer';
import path from 'node:path';
import { ALLOWED_EXTENSIONS, ALLOWED_MIME_TYPES, getStorageProvider } from '../integrations/storage/index.js';
import { Revision } from '../models/DSA.js';
import { CalendarEvent } from '../models/CalendarEvent.js';

export const dashboardRouter = Router();
dashboardRouter.use(authenticate);

dashboardRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const user = await User.findById(userId);
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [
      todayTasks,
      projects,
      dsaStats,
      recentNotes,
      recentSnippets,
      bookmarks,
      revisions,
      upcoming,
      sessions,
      activities,
    ] = await Promise.all([
      Task.find({ userId, dueDate: { $gte: startOfDay } }).sort({ dueDate: 1 }).limit(8),
      Project.find({ userId, status: { $in: ['in_progress', 'planning'] } }).limit(6),
      DSAProblem.aggregate([
        { $match: { userId: user!._id, status: 'solved' } },
        { $group: { _id: '$difficulty', count: { $sum: 1 } } },
      ]),
      Note.find({ userId }).sort({ updatedAt: -1 }).limit(5),
      Snippet.find({ userId }).sort({ updatedAt: -1 }).limit(5),
      Bookmark.find({ userId, archived: false }).sort({ createdAt: -1 }).limit(5),
      Revision.find({ userId, nextReviewAt: { $lte: new Date(Date.now() + 86400000) } }).limit(5),
      CalendarEvent.find({ userId, startAt: { $gte: startOfDay } }).sort({ startAt: 1 }).limit(5),
      CodingSession.find({ userId, startedAt: { $gte: new Date(Date.now() - 7 * 86400000) } }),
      Activity.find({ userId }).sort({ createdAt: -1 }).limit(15),
    ]);

    const codingMinutes = sessions.reduce((s, x) => s + (x.durationMinutes || 0), 0);
    const dsaTotal = dsaStats.reduce((s, x) => s + x.count, 0);

    return success(res, {
      greeting: `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${user?.name?.split(' ')[0] || 'Developer'}`,
      streak: user?.codingStreak || 0,
      codingTimeMinutes: codingMinutes,
      widgets: user?.dashboardWidgets || [],
      todayTasks,
      projects,
      dsa: {
        total: dsaTotal,
        byDifficulty: Object.fromEntries(dsaStats.map((x) => [x._id, x.count])),
      },
      recentNotes,
      recentSnippets,
      bookmarks,
      revisions,
      upcoming,
      activities,
      recommendations: [
        revisions[0] ? `Revise ${revisions[0].title} today` : 'Log a DSA problem to start spaced repetition',
        todayTasks.find((t) => t.status !== 'done')
          ? `Focus on: ${todayTasks.find((t) => t.status !== 'done')?.title}`
          : 'Add a goal for today',
        user?.careerGoal ? `Continue your ${user.careerGoal} roadmap` : 'Complete onboarding for personalized recommendations',
      ],
    });
  }),
);

dashboardRouter.patch(
  '/widgets',
  validateBody(
    z.object({
      widgets: z.array(
        z.object({
          id: z.string(),
          enabled: z.boolean(),
          order: z.number(),
        }),
      ),
    }),
  ),
  asyncHandler(async (req: AuthedRequest, res) => {
    const user = await User.findByIdAndUpdate(
      req.user!.id,
      { dashboardWidgets: req.body.widgets },
      { new: true },
    );
    return success(res, { widgets: user?.dashboardWidgets });
  }),
);

export const searchRouter = Router();
searchRouter.use(authenticate);

searchRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) return success(res, { results: [] });
    const userId = req.user!.id;
    const regex = { $regex: q, $options: 'i' };
    const [notes, snippets, projects, tasks, bookmarks, problems] = await Promise.all([
      Note.find({ userId, $or: [{ title: regex }, { content: regex }, { tags: regex }] }).limit(8).select('title category tags updatedAt'),
      Snippet.find({ userId, $or: [{ title: regex }, { description: regex }, { tags: regex }] }).limit(8).select('title language tags updatedAt'),
      Project.find({ userId, $or: [{ name: regex }, { description: regex }] }).limit(8).select('name status techStack updatedAt'),
      Task.find({ userId, $or: [{ title: regex }, { description: regex }, { tags: regex }] }).limit(8).select('title status priority dueDate'),
      Bookmark.find({ userId, $or: [{ title: regex }, { url: regex }, { tags: regex }] }).limit(8).select('title url type folder'),
      DSAProblem.find({ userId, $or: [{ title: regex }, { topic: regex }, { notes: regex }] }).limit(8).select('title topic difficulty status'),
    ]);

    const results = [
      ...notes.map((x) => ({ type: 'note', id: x._id, title: x.title, meta: x.category })),
      ...snippets.map((x) => ({ type: 'snippet', id: x._id, title: x.title, meta: x.language })),
      ...projects.map((x) => ({ type: 'project', id: x._id, title: x.name, meta: x.status })),
      ...tasks.map((x) => ({ type: 'task', id: x._id, title: x.title, meta: x.status })),
      ...bookmarks.map((x) => ({ type: 'bookmark', id: x._id, title: x.title, meta: x.type })),
      ...problems.map((x) => ({ type: 'dsa', id: x._id, title: x.title, meta: x.topic })),
    ];

    return success(res, {
      results,
      q,
      architectureNote: 'Keyword search active. Semantic/AI search can be plugged into this endpoint later.',
    });
  }),
);

export const analyticsRouter = Router();
analyticsRouter.use(authenticate);

analyticsRouter.get(
  '/overview',
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const weekAgo = new Date(Date.now() - 7 * 86400000);
    const [
      notesCreated,
      problemsSolved,
      tasksCompleted,
      overdueTasks,
      sessions,
      projects,
      allProblems,
    ] = await Promise.all([
      Note.countDocuments({ userId, createdAt: { $gte: weekAgo } }),
      DSAProblem.countDocuments({ userId, status: 'solved', solvedAt: { $gte: weekAgo } }),
      Task.countDocuments({ userId, status: 'done', completedAt: { $gte: weekAgo } }),
      Task.countDocuments({ userId, status: { $ne: 'done' }, dueDate: { $lt: new Date() } }),
      CodingSession.find({ userId, startedAt: { $gte: weekAgo } }),
      Project.find({ userId }),
      DSAProblem.find({ userId, status: 'solved' }),
    ]);

    const codingMinutes = sessions.reduce((s, x) => s + x.durationMinutes, 0);
    const topicCounts: Record<string, number> = {};
    for (const p of allProblems) topicCounts[p.topic] = (topicCounts[p.topic] || 0) + 1;
    const strongest = Object.entries(topicCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    const weakestTopic = DSA_TOPICS_LOCAL.find((t) => !topicCounts[t]) || Object.entries(topicCounts).sort((a, b) => a[1] - b[1])[0]?.[0] || 'N/A';
    const completedProjects = projects.filter((p) => p.status === 'completed').length;
    const completionRate = projects.length ? Math.round((completedProjects / projects.length) * 100) : 0;

    const hours = Math.floor(codingMinutes / 60);
    const mins = codingMinutes % 60;

    return success(res, {
      weeklyReport: {
        codingTime: `${hours}h ${mins}m`,
        problemsSolved,
        notesCreated,
        tasksCompleted,
        overdueTasks,
        strongestArea: strongest,
        weakestTopic,
        projectCompletionRate: completionRate,
        summary: [
          `You spent ${hours}h ${mins}m coding this week.`,
          `You solved ${problemsSolved} DSA problems.`,
          `Your strongest tracked topic was ${strongest}.`,
          `Your weakest / least practiced topic was ${weakestTopic}.`,
          `Project completion rate is ${completionRate}%.`,
        ],
        dataSource: 'Computed from your real DevDesk activity. Empty modules will show zeros.',
      },
      languageSessions: sessions.reduce<Record<string, number>>((acc, s) => {
        if (s.language) acc[s.language] = (acc[s.language] || 0) + s.durationMinutes;
        return acc;
      }, {}),
    });
  }),
);

const DSA_TOPICS_LOCAL = [
  'Arrays',
  'Strings',
  'Linked Lists',
  'Stack',
  'Queue',
  'Trees',
  'Graphs',
  'Recursion',
  'Backtracking',
  'Dynamic Programming',
  'Greedy',
  'Binary Search',
  'Sliding Window',
  'Two Pointer',
  'Hashing',
  'Heaps',
  'Tries',
];

analyticsRouter.post(
  '/sessions',
  validateBody(
    z.object({
      startedAt: z.coerce.date(),
      endedAt: z.coerce.date().optional(),
      durationMinutes: z.number().min(0),
      language: z.string().default(''),
      projectId: z.string().optional(),
      notes: z.string().default(''),
    }),
  ),
  asyncHandler(async (req: AuthedRequest, res) => {
    const session = await CodingSession.create({ ...req.body, userId: req.user!.id });
    return created(res, { session });
  }),
);

const notificationIdParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

const roadmapParamsSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
    itemId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

const adminUserIdParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

export const notificationsRouter = Router();
notificationsRouter.use(authenticate);

notificationsRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const [items, total, unread] = await Promise.all([
      Notification.find({ userId: req.user!.id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Notification.countDocuments({ userId: req.user!.id }),
      Notification.countDocuments({ userId: req.user!.id, read: false }),
    ]);
    return res.status(200).json({
      success: true,
      data: items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, unread },
      message: 'Operation successful',
    });
  }),
);

notificationsRouter.post(
  '/read-all',
  asyncHandler(async (req: AuthedRequest, res) => {
    await Notification.updateMany({ userId: req.user!.id, read: false }, { read: true });
    return success(res, { read: true });
  }),
);

notificationsRouter.patch(
    '/:id/read',
    validateParams(notificationIdParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    const n = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.id },
      { read: true },
      { new: true },
    );
    if (!n) throw Errors.notFound();
    return success(res, { notification: n });
  }),
);

export const roadmapRouter = Router();
roadmapRouter.use(authenticate);

roadmapRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const roadmaps = await LearningRoadmap.find({ userId: req.user!.id }).sort({ updatedAt: -1 });
    return success(res, { roadmaps });
  }),
);

roadmapRouter.post(
  '/generate',
  validateBody(z.object({ careerGoal: z.string().min(1) })),
  asyncHandler(async (req: AuthedRequest, res) => {
    await LearningRoadmap.updateMany({ userId: req.user!.id }, { isActive: false });
    const roadmap = await LearningRoadmap.create({
      userId: req.user!.id,
      ...buildRoadmapForGoal(req.body.careerGoal),
    });
    return created(res, { roadmap });
  }),
);

roadmapRouter.patch(
  '/:id/items/:itemId',
  validateBody(z.object({ completed: z.boolean().optional(), topic: z.string().optional(), description: z.string().optional() })),
    validateParams(roadmapParamsSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    const roadmap = await LearningRoadmap.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!roadmap) throw Errors.notFound();
    const item = roadmap.items.id(req.params.itemId);
    if (!item) throw Errors.notFound('Roadmap item not found');
    Object.assign(item, req.body);
    await roadmap.save();
    return success(res, { roadmap });
  }),
);

export const profileRouter = Router();

profileRouter.get(
  '/u/:username',
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ username: req.params.username.toLowerCase() });
    if (!user) throw Errors.notFound('Profile not found');
    const privacy = user.privacy;
    const [projects, snippets, problems, achievements] = await Promise.all([
      privacy.showProjects
        ? Project.find({ userId: user._id, visibility: 'public' }).select('name description techStack liveUrl githubRepo status')
        : [],
      privacy.showSnippets
        ? Snippet.find({ userId: user._id, visibility: 'public' }).select('title language description slug tags')
        : [],
      privacy.showDsa
        ? DSAProblem.aggregate([
            { $match: { userId: user._id, status: 'solved' } },
            { $group: { _id: '$difficulty', count: { $sum: 1 } } },
          ])
        : [],
      privacy.showAchievements
        ? UserAchievement.find({ userId: user._id }).populate('achievementId')
        : [],
    ]);

    return success(res, {
      profile: {
        name: user.name,
        username: user.username,
        avatarUrl: user.avatarUrl,
        bio: privacy.showBio ? user.bio : '',
        skills: privacy.showSkills ? user.preferredTechnologies : [],
        careerGoal: user.careerGoal,
        level: user.level,
        xp: user.xp,
      },
      projects,
      snippets,
      dsa: privacy.showDsa ? Object.fromEntries((problems as Array<{ _id: string; count: number }>).map((p) => [p._id, p.count])) : null,
      achievements,
    });
  }),
);

profileRouter.patch(
  '/me',
  authenticate,
  validateBody(
    z.object({
      name: z.string().optional(),
      bio: z.string().max(1000).optional(),
      avatarUrl: z.string().optional(),
      theme: z.enum(['system', 'light', 'dark']).optional(),
      privacy: z.record(z.boolean()).optional(),
      notificationPrefs: z.record(z.boolean()).optional(),
    }),
  ),
  asyncHandler(async (req: AuthedRequest, res) => {
    const user = await User.findByIdAndUpdate(req.user!.id, req.body, { new: true });
    return success(res, { user });
  }),
);

export const achievementsRouter = Router();
achievementsRouter.use(authenticate);

achievementsRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const [all, unlocked] = await Promise.all([
      Achievement.find().lean(),
      UserAchievement.find({ userId: req.user!.id }).lean(),
    ]);
    const unlockedIds = new Set(unlocked.map((u) => String(u.achievementId)));
    return success(res, {
      achievements: all.map((a) => ({
        ...a,
        unlocked: unlockedIds.has(String(a._id)),
        unlockedAt: unlocked.find((u) => String(u.achievementId) === String(a._id))?.unlockedAt,
      })),
    });
  }),
);

export const activityRouter = Router();
activityRouter.use(authenticate);

activityRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const type = req.query.type ? String(req.query.type) : undefined;
    const filter: Record<string, unknown> = { userId: req.user!.id };
    if (type) filter.type = type;
    const activities = await Activity.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return success(res, { activities });
  }),
);

export const filesRouter = Router();
filesRouter.use(authenticate);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.UPLOAD_MAX_BYTES },
});

filesRouter.post(
  '/',
  upload.single('file'),
  asyncHandler(async (req: AuthedRequest, res) => {
    if (!req.file) throw Errors.badRequest('File required');
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(req.file.mimetype)) {
      throw Errors.validation('File type not allowed');
    }
    const stored = await getStorageProvider().upload(req.file);
    const asset = await FileAsset.create({
      userId: req.user!.id,
      filename: stored.key,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      storageKey: stored.key,
      url: stored.url,
      provider: stored.provider,
    });
    return created(res, { file: asset });
  }),
);

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole('admin'));

adminRouter.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [users, notes, projects, problems, sessions] = await Promise.all([
      User.countDocuments(),
      Note.countDocuments(),
      Project.countDocuments(),
      DSAProblem.countDocuments(),
      CodingSession.countDocuments(),
    ]);
    return success(res, {
      users,
      notes,
      projects,
      problems,
      sessions,
      database: getDatabaseStatus(),
      version: '1.0.0',
      environment: env.NODE_ENV,
    });
  }),
);

adminRouter.get(
  '/users',
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const [items, total] = await Promise.all([
      User.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select('-passwordHash'),
      User.countDocuments(),
    ]);
    return paginated(res, items, { page, limit, total });
  }),
);

adminRouter.post(
  '/users/:id/suspend',
  validateBody(z.object({ suspended: z.boolean(), reason: z.string().default('') })),
    validateParams(adminUserIdParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { suspended: req.body.suspended, suspendedReason: req.body.reason },
      { new: true },
    );
    if (!user) throw Errors.notFound();
    await logAudit({
      userId: req.user!.id,
      action: req.body.suspended ? 'admin.suspend_user' : 'admin.unsuspend_user',
      meta: { targetUserId: req.params.id, reason: req.body.reason },
    });
    return success(res, { user });
  }),
);

adminRouter.get(
  '/achievements',
  asyncHandler(async (_req, res) => {
    const achievements = await Achievement.find().lean();
    return success(res, { achievements });
  }),
);

export const healthRouter = Router();
healthRouter.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      api: 'up',
      database: getDatabaseStatus(),
      version: '1.0.0',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    },
    message: 'Healthy',
  });
});
