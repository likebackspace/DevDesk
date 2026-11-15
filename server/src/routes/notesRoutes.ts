import { Router } from 'express';
import { z } from 'zod';
import { Note, NoteVersion } from '../models/Note.js';
import {
    authenticate,
    type AuthedRequest,
    validateBody,
    validateParams,
} from '../middleware/auth.js';1
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, paginated, success } from '../utils/apiResponse.js';
import { deleteOwnedOrThrow, getOwnedOrThrow, listOwned } from '../services/crudHelpers.js';
import { logActivity } from '../services/common.js';

const noteSchema = z.object({
  title: z.string().min(1).max(300),
  content: z.string().default(''),
  type: z.enum(['note', 'article', 'documentation', 'tutorial', 'cheatsheet', 'study']).default('note'),
  category: z
    .enum([
      'React',
      'JavaScript',
      'Node.js',
      'Databases',
      'DevOps',
      'DSA',
      'AI',
      'System Design',
      'College Subjects',
      'Personal',
      'Other',
    ])
    .default('Personal'),
  tags: z.array(z.string()).default([]),
  favorite: z.boolean().optional(),
  visibility: z.enum(['private', 'public']).default('private'),
  relatedNoteIds: z.array(z.string()).optional(),
});
const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ID'),
});

export const notesRouter = Router();
notesRouter.use(authenticate);

notesRouter.get(
    '/',
    asyncHandler(async (req: AuthedRequest, res) => {
    const extra: Record<string, unknown> = {};
    if (req.query.category) extra.category = req.query.category;
    if (req.query.favorite === 'true') extra.favorite = true;
      const result = await listOwned(
          Note,
          req.user!.id,
          req.query as Record<string, unknown>,
          ['title', 'content', 'tags'],
          extra,
          ['title', 'category', 'updatedAt', 'createdAt'],
      );
    return paginated(res, result.items, result);
  }),
);

notesRouter.get(
  '/graph',
  asyncHandler(async (req: AuthedRequest, res) => {
    const notes = await Note.find({ userId: req.user!.id }).select('title category relatedNoteIds tags').lean();
    const nodes = notes.map((n) => ({
      id: String(n._id),
      label: n.title,
      category: n.category,
      tags: n.tags,
    }));
    const edges: Array<{ source: string; target: string }> = [];
    for (const n of notes) {
      for (const related of n.relatedNoteIds || []) {
        edges.push({ source: String(n._id), target: String(related) });
      }
    }
    return success(res, { nodes, edges });
  }),
);

notesRouter.get(
    '/:id',
    validateParams(idParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
        const note = await getOwnedOrThrow(Note, req.params.id, req.user!.id);
        return success(res, { note });
    }),
);

notesRouter.post(
  '/',
  validateBody(noteSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const note = await Note.create({ ...req.body, userId: req.user!.id });
    await NoteVersion.create({
      noteId: note._id,
      userId: req.user!.id,
      title: note.title,
      content: note.content,
      version: 1,
    });
    await logActivity({
      userId: req.user!.id,
      type: 'note_created',
      title: `Created note: ${note.title}`,
      entityType: 'note',
      entityId: note._id,
    });
    return created(res, { note });
  }),
);

notesRouter.patch(
    '/:id',
    validateParams(idParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    const note = await getOwnedOrThrow(Note, req.params.id, req.user!.id);
    Object.assign(note, req.body);
    note.version += 1;
    await note.save();
    await NoteVersion.create({
      noteId: note._id,
      userId: req.user!.id,
      title: note.title,
      content: note.content,
      version: note.version,
    });
    await logActivity({
      userId: req.user!.id,
      type: 'note_updated',
      title: `Updated note: ${note.title}`,
      entityType: 'note',
      entityId: note._id,
    });
    return success(res, { note });
  }),
);

notesRouter.get(
    '/:id/versions',
    validateParams(idParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    await getOwnedOrThrow(Note, req.params.id, req.user!.id);
    const versions = await NoteVersion.find({ noteId: req.params.id, userId: req.user!.id })
      .sort({ version: -1 })
      .lean();
    return success(res, { versions });
  }),
);

notesRouter.delete(
    '/:id',
    validateParams(idParamSchema),
    asyncHandler(async (req: AuthedRequest, res) => {
    await deleteOwnedOrThrow(Note, req.params.id, req.user!.id);
    await NoteVersion.deleteMany({ noteId: req.params.id, userId: req.user!.id });
    return success(res, { deleted: true });
  }),
);
