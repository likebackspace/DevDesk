import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import path from 'node:path';
import { env } from './config/env.js';
import { requestIdMiddleware, errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/authRoutes.js';
import { notesRouter } from './routes/notesRoutes.js';
import { snippetsRouter } from './routes/snippetsRoutes.js';
import { projectsRouter } from './routes/projectsRoutes.js';
import { tasksRouter } from './routes/tasksRoutes.js';
import { dsaRouter } from './routes/dsaRoutes.js';
import { bookmarksRouter } from './routes/bookmarksRoutes.js';
import { calendarRouter } from './routes/calendarRoutes.js';
import { githubRouter } from './routes/githubRoutes.js';
import { aiRouter } from './routes/aiRoutes.js';
import {
  achievementsRouter,
  activityRouter,
  adminRouter,
  analyticsRouter,
  dashboardRouter,
  filesRouter,
  healthRouter,
  notificationsRouter,
  profileRouter,
  roadmapRouter,
  searchRouter,
} from './routes/miscRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestIdMiddleware);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  if (env.ENABLE_REQUEST_LOGGING && env.NODE_ENV !== 'test') {
    app.use(
      morgan((tokens, req, res) =>
        JSON.stringify({
          requestId: (req as express.Request & { requestId?: string }).requestId,
          method: tokens.method(req, res),
          route: tokens.url(req, res),
          status: Number(tokens.status(req, res)),
          responseTimeMs: Number(tokens['response-time'](req, res)),
        }),
      ),
    );
  }

  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/notes', notesRouter);
  app.use('/api/snippets', snippetsRouter);
  app.use('/api/projects', projectsRouter);
  app.use('/api/tasks', tasksRouter);
  app.use('/api/dsa', dsaRouter);
  app.use('/api/bookmarks', bookmarksRouter);
  app.use('/api/calendar', calendarRouter);
  app.use('/api/github', githubRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/search', searchRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/roadmaps', roadmapRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/achievements', achievementsRouter);
  app.use('/api/activity', activityRouter);
  app.use('/api/files', filesRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/users', profileRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
