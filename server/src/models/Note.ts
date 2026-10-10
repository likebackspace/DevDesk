import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const noteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    content: { type: String, default: '' },
    type: {
      type: String,
      enum: ['note', 'article', 'documentation', 'tutorial', 'cheatsheet', 'study'],
      default: 'note',
    },
    category: {
      type: String,
      enum: [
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
      ],
      default: 'Personal',
      index: true,
    },
    tags: [{ type: String, index: true }],
    favorite: { type: Boolean, default: false, index: true },
    visibility: { type: String, enum: ['private', 'public'], default: 'private', index: true },
    relatedNoteIds: [{ type: Schema.Types.ObjectId, ref: 'Note' }],
    version: { type: Number, default: 1 },
  },
  { timestamps: true },
);

noteSchema.index({ title: 'text', content: 'text', tags: 'text' });
noteSchema.index({ userId: 1, updatedAt: -1 });

export type INote = InferSchemaType<typeof noteSchema> & { _id: mongoose.Types.ObjectId };
export const Note: Model<INote> = mongoose.models.Note || mongoose.model<INote>('Note', noteSchema);

const noteVersionSchema = new Schema(
  {
    noteId: { type: Schema.Types.ObjectId, ref: 'Note', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, default: '' },
    version: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export type INoteVersion = InferSchemaType<typeof noteVersionSchema> & { _id: mongoose.Types.ObjectId };
export const NoteVersion: Model<INoteVersion> =
  mongoose.models.NoteVersion || mongoose.model<INoteVersion>('NoteVersion', noteVersionSchema);
