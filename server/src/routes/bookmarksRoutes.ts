import { Router } from 'express';
import { z } from 'zod';
import { Bookmark } from '../models/Bookmark.js';
import {
    authenticate,
    type AuthedRequest,
    validateBody,
    validateParams,
} from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, paginated, success } from '../utils/apiResponse.js';
import { deleteOwnedOrThrow, getOwnedOrThrow, listOwned } from '../services/crudHelpers.js';
import { logActivity } from '../services/common.js';

function inferBookmarkType(url: string): string {
  const u = url.toLowerCase();
  if (u.includes('github.com')) return 'github';
  if (u.includes('stackoverflow.com')) return 'stackoverflow';
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  if (u.includes('docs.') || u.includes('/docs')) return 'docs';
  return 'other';
}

function inferTitle(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const bookmarkSchema = z.object({
  url: z.string().url(),
  title: z.string().optional(),
  description: z.string().default(''),
  type: z
    .enum(['github', 'docs', 'article', 'stackoverflow', 'youtube', 'course', 'tool', 'api', 'other'])
    .optional(),
  tags: z.array(z.string()).default([]),
  folder: z.string().default('Inbox'),
  favorite: z.boolean().optional(),
  archived: z.boolean().optional(),
  read: z.boolean().optional(),
});
const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});
export const bookmarksRouter = Router();
bookmarksRouter.use(authenticate);

bookmarksRouter.get(
    '/:id',
    validateParams(idParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    const extra: Record<string, unknown> = { archived: req.query.archived === 'true' };
    if (req.query.folder) extra.folder = req.query.folder;
    if (req.query.favorite === 'true') extra.favorite = true;
      const result = await listOwned(
          Bookmark,
          req.user!.id,
          req.query as Record<string, unknown>,
          ['title', 'description', 'url', 'tags'],
          extra,
          ['title', 'createdAt', 'updatedAt'],
      );
    return paginated(res, result.items, result);
  }),
);

bookmarksRouter.post(
  '/',
  validateBody(bookmarkSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const type = req.body.type || inferBookmarkType(req.body.url);
    const title = req.body.title || inferTitle(req.body.url);
    const bookmark = await Bookmark.create({
      ...req.body,
      title,
      type,
      userId: req.user!.id,
      aiCategory: type,
      favicon: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(new URL(req.body.url).hostname)}&sz=64`,
    });
    await logActivity({
      userId: req.user!.id,
      type: 'bookmark_added',
      title: `Bookmarked: ${bookmark.title}`,
      entityType: 'bookmark',
      entityId: bookmark._id,
    });
    return created(res, { bookmark });
  }),
);

bookmarksRouter.patch(
  '/:id',
  validateBody(bookmarkSchema.partial()),
  asyncHandler(async (req: AuthedRequest, res) => {
    const bookmark = await getOwnedOrThrow(Bookmark, req.params.id, req.user!.id);
    Object.assign(bookmark, req.body);
    await bookmark.save();
    return success(res, { bookmark });
  }),
);

bookmarksRouter.delete(
    '/:id',
    validateParams(idParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    await deleteOwnedOrThrow(Bookmark, req.params.id, req.user!.id);
    return success(res, { deleted: true });
  }),
);
