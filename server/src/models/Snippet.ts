import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const snippetSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 2000 },
    language: {
      type: String,
      enum: ['javascript', 'typescript', 'python', 'java', 'cpp', 'sql', 'bash', 'json', 'html', 'css', 'other'],
      required: true,
      index: true,
    },
    code: { type: String, required: true },
    tags: [{ type: String, index: true }],
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    visibility: { type: String, enum: ['private', 'public'], default: 'private', index: true },
    favorite: { type: Boolean, default: false },
    version: { type: Number, default: 1 },
    slug: { type: String, unique: true, sparse: true },
  },
  { timestamps: true },
);

snippetSchema.index(
  { title: 'text', description: 'text', code: 'text', tags: 'text' },
  { default_language: 'none', language_override: 'searchLanguage' },
);
snippetSchema.index({ userId: 1, updatedAt: -1 });

export type ISnippet = InferSchemaType<typeof snippetSchema> & { _id: mongoose.Types.ObjectId };
export const Snippet: Model<ISnippet> =
  mongoose.models.Snippet || mongoose.model<ISnippet>('Snippet', snippetSchema);

const snippetVersionSchema = new Schema(
  {
    snippetId: { type: Schema.Types.ObjectId, ref: 'Snippet', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: String,
    code: String,
    language: String,
    version: Number,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export type ISnippetVersion = InferSchemaType<typeof snippetVersionSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const SnippetVersion: Model<ISnippetVersion> =
  mongoose.models.SnippetVersion || mongoose.model<ISnippetVersion>('SnippetVersion', snippetVersionSchema);
