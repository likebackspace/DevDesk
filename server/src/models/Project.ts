import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const projectMemberSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'admin', 'member', 'viewer'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const projectSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 5000 },
    techStack: [{ type: String }],
    githubRepo: { type: String, default: '' },
    liveUrl: { type: String, default: '' },
    status: {
      type: String,
      enum: ['idea', 'planning', 'in_progress', 'paused', 'completed', 'archived'],
      default: 'idea',
      index: true,
    },
    startDate: { type: Date },
    deadline: { type: Date },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    members: [projectMemberSchema],
    visibility: { type: String, enum: ['private', 'public'], default: 'private' },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

projectSchema.index({ name: 'text', description: 'text', techStack: 'text' });
projectSchema.index({ userId: 1, updatedAt: -1 });

export type IProject = InferSchemaType<typeof projectSchema> & { _id: mongoose.Types.ObjectId };
export const Project: Model<IProject> =
  mongoose.models.Project || mongoose.model<IProject>('Project', projectSchema);

const milestoneSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    dueDate: { type: Date },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

export type IMilestone = InferSchemaType<typeof milestoneSchema> & { _id: mongoose.Types.ObjectId };
export const Milestone: Model<IMilestone> =
  mongoose.models.Milestone || mongoose.model<IMilestone>('Milestone', milestoneSchema);
