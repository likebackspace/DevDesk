import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const subtaskSchema = new Schema(
  {
    title: { type: String, required: true },
    completed: { type: Boolean, default: false },
  },
  { _id: true },
);

const taskSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, default: '' },
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium', index: true },
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'review', 'done', 'cancelled'],
      default: 'todo',
      index: true,
    },
    dueDate: { type: Date, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', index: true },
    tags: [{ type: String }],
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User' },
    subtasks: [subtaskSchema],
    attachments: [{ type: Schema.Types.ObjectId, ref: 'FileAsset' }],
    recurring: {
      enabled: { type: Boolean, default: false },
      frequency: { type: String, enum: ['daily', 'weekly', 'monthly', 'none'], default: 'none' },
    },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

taskSchema.index({ title: 'text', description: 'text', tags: 'text' });
taskSchema.index({ userId: 1, status: 1, dueDate: 1 });

export type ITask = InferSchemaType<typeof taskSchema> & { _id: mongoose.Types.ObjectId };
export const Task: Model<ITask> = mongoose.models.Task || mongoose.model<ITask>('Task', taskSchema);
