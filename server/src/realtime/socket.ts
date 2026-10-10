import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { verifyToken } from '../utils/auth.js';
import { logger } from '../utils/logger.js';

type PresenceMap = Map<string, Set<string>>;

export function initSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    },
  });

  const projectPresence: PresenceMap = new Map();

  io.use((socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string) ||
        (socket.handshake.headers.authorization?.replace('Bearer ', '') as string);
      if (!token) return next(new Error('Unauthorized'));
      const payload = verifyToken(token);
      if (payload.type !== 'access') return next(new Error('Unauthorized'));
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);
    logger.debug('Socket connected', { userId, socketId: socket.id });

    socket.on('project:join', (projectId: string) => {
      socket.join(`project:${projectId}`);
      if (!projectPresence.has(projectId)) projectPresence.set(projectId, new Set());
      projectPresence.get(projectId)!.add(userId);
      io.to(`project:${projectId}`).emit('project:presence', {
        projectId,
        viewers: [...projectPresence.get(projectId)!],
      });
    });

    socket.on('project:leave', (projectId: string) => {
      socket.leave(`project:${projectId}`);
      projectPresence.get(projectId)?.delete(userId);
      io.to(`project:${projectId}`).emit('project:presence', {
        projectId,
        viewers: [...(projectPresence.get(projectId) || [])],
      });
    });

    socket.on('project:comment', (payload: { projectId: string; comment: unknown }) => {
      io.to(`project:${payload.projectId}`).emit('project:comment', payload);
    });

    socket.on('task:updated', (payload: { projectId?: string; task: unknown }) => {
      if (payload.projectId) io.to(`project:${payload.projectId}`).emit('task:updated', payload);
      io.to(`user:${userId}`).emit('task:updated', payload);
    });

    socket.on('disconnect', () => {
      for (const [projectId, viewers] of projectPresence.entries()) {
        if (viewers.delete(userId)) {
          io.to(`project:${projectId}`).emit('project:presence', {
            projectId,
            viewers: [...viewers],
          });
        }
      }
    });
  });

  return io;
}

export type AppSocketServer = ReturnType<typeof initSocket>;
