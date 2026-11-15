import { Router } from 'express';
import { z } from 'zod';
import { nanoid } from 'nanoid';
import { Snippet, SnippetVersion } from '../models/Snippet.js';
import { authenticate, type AuthedRequest, validateBody, validateParams } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, paginated, success } from '../utils/apiResponse.js';
import { deleteOwnedOrThrow, getOwnedOrThrow, listOwned } from '../services/crudHelpers.js';
import { logActivity } from '../services/common.js';
import { Errors } from '../utils/errors.js';

const snippetSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).default(''),
  language: z.enum([
    'javascript',
    'typescript',
    'python',
    'java',
    'cpp',
    'sql',
    'bash',
    'json',
    'html',
    'css',
    'other',
  ]),
  code: z.string().min(1),
  tags: z.array(z.string()).default([]),
  projectId: z.string().optional(),
  visibility: z.enum(['private', 'public']).default('private'),
  favorite: z.boolean().optional(),
});
const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});
export const snippetsRouter = Router();

snippetsRouter.get(
  '/public/:slug',
  asyncHandler(async (req, res) => {
    const snippet = await Snippet.findOne({ slug: req.params.slug, visibility: 'public' }).lean();
    if (!snippet) throw Errors.notFound('Snippet not found');
    return success(res, { snippet });
  }),
);

snippetsRouter.use(authenticate);

snippetsRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const extra: Record<string, unknown> = {};
    if (req.query.language) extra.language = req.query.language;
    if (req.query.favorite === 'true') extra.favorite = true;
      const result = await listOwned(
          Snippet,
          req.user!.id,
          req.query as Record<string, unknown>,
          ['title', 'description', 'tags', 'code'],
          extra,
          ['title', 'language', 'updatedAt', 'createdAt'],
      );
    return paginated(res, result.items, result);
  }),
);

snippetsRouter.get(
  '/:id',
    validateParams(idParamSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const snippet = await getOwnedOrThrow(Snippet, req.params.id, req.user!.id);
    return success(res, { snippet });
  }),
);

snippetsRouter.post(
  '/',
  validateBody(snippetSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const snippet = await Snippet.create({
      ...req.body,
      userId: req.user!.id,
      slug: req.body.visibility === 'public' ? nanoid(10) : undefined,
    });
    await SnippetVersion.create({
      snippetId: snippet._id,
      userId: req.user!.id,
      title: snippet.title,
      code: snippet.code,
      language: snippet.language,
      version: 1,
    });
    await logActivity({
      userId: req.user!.id,
      type: 'snippet_created',
      title: `Created snippet: ${snippet.title}`,
      entityType: 'snippet',
      entityId: snippet._id,
    });
    return created(res, { snippet });
  }),
);

snippetsRouter.post(
  '/:id/duplicate',
    validateParams(idParamSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const original = await getOwnedOrThrow(Snippet, req.params.id, req.user!.id);
    const snippet = await Snippet.create({
      userId: req.user!.id,
      title: `${original.title} (copy)`,
      description: original.description,
      language: original.language,
      code: original.code,
      tags: original.tags,
      projectId: original.projectId,
      visibility: 'private',
    });
    return created(res, { snippet });
  }),
);

snippetsRouter.patch(
  '/:id',
    validateParams(idParamSchema),
  validateBody(snippetSchema.partial()),
  asyncHandler(async (req: AuthedRequest, res) => {
    const snippet = await getOwnedOrThrow(Snippet, req.params.id, req.user!.id);
    Object.assign(snippet, req.body);
    if (snippet.visibility === 'public' && !snippet.slug) snippet.slug = nanoid(10);
    snippet.version += 1;
    await snippet.save();
    await SnippetVersion.create({
      snippetId: snippet._id,
      userId: req.user!.id,
      title: snippet.title,
      code: snippet.code,
      language: snippet.language,
      version: snippet.version,
    });
    return success(res, { snippet });
  }),
);

snippetsRouter.get(
  '/:id/versions',
    validateParams(idParamSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    await getOwnedOrThrow(Snippet, req.params.id, req.user!.id);
    const versions = await SnippetVersion.find({ snippetId: req.params.id }).sort({ version: -1 }).lean();
    return success(res, { versions });
  }),
);

snippetsRouter.delete(
  '/:id',    validateParams(idParamSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    await deleteOwnedOrThrow(Snippet, req.params.id, req.user!.id);
    return success(res, { deleted: true });
  }),
);
