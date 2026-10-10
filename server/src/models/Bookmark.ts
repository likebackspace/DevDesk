import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const bookmarkSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    url: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    favicon: { type: String, default: '' },
    type: {
      type: String,
      enum: ['github', 'docs', 'article', 'stackoverflow', 'youtube', 'course', 'tool', 'api', 'other'],
      default: 'other',
      index: true,
    },
    tags: [{ type: String, index: true }],
    folder: { type: String, default: 'Inbox', index: true },
    favorite: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    read: { type: Boolean, default: false },
    aiCategory: { type: String, default: '' },
  },
  { timestamps: true },
);

bookmarkSchema.index({ title: 'text', description: 'text', url: 'text', tags: 'text' });
bookmarkSchema.index({ userId: 1, createdAt: -1 });

export type IBookmark = InferSchemaType<typeof bookmarkSchema> & { _id: mongoose.Types.ObjectId };
export const Bookmark: Model<IBookmark> =
  mongoose.models.Bookmark || mongoose.model<IBookmark>('Bookmark', bookmarkSchema);
