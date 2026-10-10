import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const githubAccountSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    githubId: { type: String, required: true },
    username: { type: String, required: true },
    avatarUrl: { type: String, default: '' },
    accessTokenEncrypted: { type: String, select: false },
    scope: { type: String, default: '' },
    followers: { type: Number, default: 0 },
    following: { type: Number, default: 0 },
    publicRepos: { type: Number, default: 0 },
    connectedAt: { type: Date, default: Date.now },
    lastSyncedAt: { type: Date },
    isMock: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type IGitHubAccount = InferSchemaType<typeof githubAccountSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const GitHubAccount: Model<IGitHubAccount> =
  mongoose.models.GitHubAccount || mongoose.model<IGitHubAccount>('GitHubAccount', githubAccountSchema);

const githubRepositorySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    githubId: { type: String, required: true },
    name: { type: String, required: true },
    fullName: { type: String, required: true },
    description: { type: String, default: '' },
    language: { type: String, default: '' },
    stars: { type: Number, default: 0 },
    forks: { type: Number, default: 0 },
    openIssues: { type: Number, default: 0 },
    url: { type: String, default: '' },
    pushedAt: { type: Date },
    private: { type: Boolean, default: false },
  },
  { timestamps: true },
);

githubRepositorySchema.index({ userId: 1, stars: -1 });

export type IGitHubRepository = InferSchemaType<typeof githubRepositorySchema> & {
  _id: mongoose.Types.ObjectId;
};
export const GitHubRepository: Model<IGitHubRepository> =
  mongoose.models.GitHubRepository ||
  mongoose.model<IGitHubRepository>('GitHubRepository', githubRepositorySchema);
