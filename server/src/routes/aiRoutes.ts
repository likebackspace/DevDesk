import { Router } from 'express';
import { z } from 'zod';
import { AIConversation, AIMessage } from '../models/Activity.js';
import { Note } from '../models/Note.js';
import { Project } from '../models/Project.js';
import { DSAProblem } from '../models/DSA.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { authenticate, type AuthedRequest, validateBody,validateParams } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, success } from '../utils/apiResponse.js';
import { getAIProvider } from '../integrations/ai/index.js';
import { Errors } from '../utils/errors.js';

const conversationIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});
export const aiRouter = Router();
aiRouter.use(authenticate);

aiRouter.get(
  '/status',
  asyncHandler(async (_req, res) => {
    const provider = getAIProvider();
    return success(res, {
      provider: provider.name,
      configured: provider.configured,
      usingMock: provider.name === 'mock',
      message:
        provider.name === 'mock'
          ? 'AI is running in mock mode. Set AI_API_KEY to enable a real provider.'
          : 'AI provider ready',
    });
  }),
);

aiRouter.get(
  '/conversations',
  asyncHandler(async (req: AuthedRequest, res) => {
    const conversations = await AIConversation.find({ userId: req.user!.id }).sort({ updatedAt: -1 }).lean();
    return success(res, { conversations });
  }),
);

aiRouter.post(
  '/conversations',
  validateBody(z.object({ title: z.string().optional(), contextEnabled: z.boolean().default(true) })),
  asyncHandler(async (req: AuthedRequest, res) => {
    const conversation = await AIConversation.create({
      userId: req.user!.id,
      title: req.body.title || 'New conversation',
      contextEnabled: req.body.contextEnabled,
    });
    return created(res, { conversation });
  }),
);

aiRouter.get(
    '/conversations/:id',
    validateParams(conversationIdParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    const conversation = await AIConversation.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!conversation) throw Errors.notFound('Conversation not found');
    const messages = await AIMessage.find({ conversationId: conversation._id }).sort({ createdAt: 1 }).lean();
    return success(res, { conversation, messages });
  }),
);

aiRouter.post(
  '/conversations/:id/messages',
  validateBody(
    z.object({
      content: z.string().min(1).max(20000),
      mode: z
        .enum(['general', 'explain', 'debug', 'optimize', 'tests', 'docs', 'quiz', 'roadmap', 'career', 'productivity'])
        .default('general'),
    }),
  ), validateParams(conversationIdParamSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const conversation = await AIConversation.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!conversation) throw Errors.notFound('Conversation not found');

    await AIMessage.create({
      conversationId: conversation._id,
      userId: req.user!.id,
      role: 'user',
      content: req.body.content,
    });

    let contextBlock = '';
    if (conversation.contextEnabled) {
      const [user, notes, projects, problems, tasks] = await Promise.all([
        User.findById(req.user!.id).select('name careerGoal skillLevel languages'),
        Note.find({ userId: req.user!.id }).sort({ updatedAt: -1 }).limit(5).select('title category'),
        Project.find({ userId: req.user!.id }).limit(5).select('name status techStack'),
        DSAProblem.find({ userId: req.user!.id, status: 'solved' }).limit(10).select('title topic difficulty'),
        Task.find({ userId: req.user!.id, status: { $ne: 'done' } }).limit(5).select('title priority dueDate'),
      ]);
      contextBlock = JSON.stringify({
        profile: user,
        recentNotes: notes,
        projects,
        recentSolved: problems,
        openTasks: tasks,
      });
    }

    const system = [
      'You are DevDesk AI, a careful developer assistant.',
      'Never claim certainty when uncertain.',
      'Clearly mark advice as AI-generated.',
      `Mode: ${req.body.mode}`,
      contextBlock ? `User DevDesk context (permission granted):\n${contextBlock}` : 'No workspace context attached.',
    ].join('\n');

    const provider = getAIProvider();
    const answer = await provider.chat([
      { role: 'system', content: system },
      { role: 'user', content: req.body.content },
    ]);

    const assistantMessage = await AIMessage.create({
      conversationId: conversation._id,
      userId: req.user!.id,
      role: 'assistant',
      content: answer,
      isAiGenerated: true,
      provider: provider.name,
    });

    if (conversation.title === 'New conversation') {
      conversation.title = req.body.content.slice(0, 60);
      await conversation.save();
    }

    return created(res, {
      message: assistantMessage,
      notice: provider.name === 'mock' ? 'Response generated by mock AI provider.' : 'AI-generated response',
    });
  }),
);
