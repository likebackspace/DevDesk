import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const activitySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'note_created',
        'note_updated',
        'snippet_created',
        'project_created',
        'task_completed',
        'dsa_solved',
        'bookmark_added',
        'achievement_unlocked',
        'coding_session',
        'login',
        'other',
      ],
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    entityType: { type: String },
    entityId: { type: Schema.Types.ObjectId },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

activitySchema.index({ userId: 1, createdAt: -1 });

export type IActivity = InferSchemaType<typeof activitySchema> & { _id: mongoose.Types.ObjectId };
export const Activity: Model<IActivity> =
  mongoose.models.Activity || mongoose.model<IActivity>('Activity', activitySchema);

const codingSessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date },
    durationMinutes: { type: Number, default: 0 },
    language: { type: String, default: '' },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    notes: { type: String, default: '' },
  },
  { timestamps: true },
);

codingSessionSchema.index({ userId: 1, startedAt: -1 });

export type ICodingSession = InferSchemaType<typeof codingSessionSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const CodingSession: Model<ICodingSession> =
  mongoose.models.CodingSession || mongoose.model<ICodingSession>('CodingSession', codingSessionSchema);

const commentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    entityType: { type: String, enum: ['project', 'task', 'note'], required: true },
    entityId: { type: Schema.Types.ObjectId, required: true, index: true },
    body: { type: String, required: true, maxlength: 5000 },
  },
  { timestamps: true },
);

export type IComment = InferSchemaType<typeof commentSchema> & { _id: mongoose.Types.ObjectId };
export const Comment: Model<IComment> =
  mongoose.models.Comment || mongoose.model<IComment>('Comment', commentSchema);

const fileAssetSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    storageKey: { type: String, required: true },
    url: { type: String, required: true },
    provider: { type: String, enum: ['local', 's3'], default: 'local' },
  },
  { timestamps: true },
);

export type IFileAsset = InferSchemaType<typeof fileAssetSchema> & { _id: mongoose.Types.ObjectId };
export const FileAsset: Model<IFileAsset> =
  mongoose.models.FileAsset || mongoose.model<IFileAsset>('FileAsset', fileAssetSchema);

const auditLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    action: { type: String, required: true, index: true },
    ip: { type: String },
    userAgent: { type: String },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

auditLogSchema.index({ createdAt: -1 });

export type IAuditLog = InferSchemaType<typeof auditLogSchema> & { _id: mongoose.Types.ObjectId };
export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog || mongoose.model<IAuditLog>('AuditLog', auditLogSchema);

const aiConversationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, default: 'New conversation' },
    contextEnabled: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type IAIConversation = InferSchemaType<typeof aiConversationSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const AIConversation: Model<IAIConversation> =
  mongoose.models.AIConversation ||
  mongoose.model<IAIConversation>('AIConversation', aiConversationSchema);

const aiMessageSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'AIConversation', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    isAiGenerated: { type: Boolean, default: false },
    provider: { type: String, default: 'mock' },
  },
  { timestamps: true },
);

export type IAIMessage = InferSchemaType<typeof aiMessageSchema> & { _id: mongoose.Types.ObjectId };
export const AIMessage: Model<IAIMessage> =
  mongoose.models.AIMessage || mongoose.model<IAIMessage>('AIMessage', aiMessageSchema);
