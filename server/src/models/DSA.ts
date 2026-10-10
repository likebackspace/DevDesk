import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

export const DSA_TOPICS = [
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
] as const;

const dsaProblemSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true, index: true },
    topic: { type: String, enum: DSA_TOPICS, required: true, index: true },
    platform: {
      type: String,
      enum: ['leetcode', 'gfg', 'hackerrank', 'codeforces', 'atcoder', 'other'],
      default: 'leetcode',
    },
    url: { type: String, default: '' },
    timeTakenMinutes: { type: Number, default: 0 },
    attempts: { type: Number, default: 1 },
    notes: { type: String, default: '' },
    solution: { type: String, default: '' },
    status: {
      type: String,
      enum: ['todo', 'attempted', 'solved', 'revising'],
      default: 'solved',
      index: true,
    },
    solvedAt: { type: Date, default: Date.now },
    revisionStatus: {
      type: String,
      enum: ['new', 'learning', 'reviewing', 'mastered'],
      default: 'new',
    },
  },
  { timestamps: true },
);

dsaProblemSchema.index({ title: 'text', notes: 'text', topic: 'text' });
dsaProblemSchema.index({ userId: 1, solvedAt: -1 });

export type IDSAProblem = InferSchemaType<typeof dsaProblemSchema> & { _id: mongoose.Types.ObjectId };
export const DSAProblem: Model<IDSAProblem> =
  mongoose.models.DSAProblem || mongoose.model<IDSAProblem>('DSAProblem', dsaProblemSchema);

const revisionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resourceType: { type: String, enum: ['dsa', 'note', 'topic'], required: true },
    resourceId: { type: Schema.Types.ObjectId, required: true, index: true },
    title: { type: String, required: true },
    nextReviewAt: { type: Date, required: true, index: true },
    intervalDays: { type: Number, default: 1 },
    easeFactor: { type: Number, default: 2.5 },
    repetitions: { type: Number, default: 0 },
    lastRating: { type: String, enum: ['easy', 'good', 'difficult', 'need_revision'] },
  },
  { timestamps: true },
);

revisionSchema.index({ userId: 1, nextReviewAt: 1 });

export type IRevision = InferSchemaType<typeof revisionSchema> & { _id: mongoose.Types.ObjectId };
export const Revision: Model<IRevision> =
  mongoose.models.Revision || mongoose.model<IRevision>('Revision', revisionSchema);
