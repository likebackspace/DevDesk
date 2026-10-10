import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const dashboardWidgetSchema = new Schema(
  {
    id: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const privacySchema = new Schema(
  {
    showBio: { type: Boolean, default: true },
    showSkills: { type: Boolean, default: true },
    showProjects: { type: Boolean, default: true },
    showGithub: { type: Boolean, default: false },
    showDsa: { type: Boolean, default: true },
    showAchievements: { type: Boolean, default: true },
    showRoadmap: { type: Boolean, default: false },
    showSnippets: { type: Boolean, default: true },
  },
  { _id: false },
);

const notificationPrefsSchema = new Schema(
  {
    email: { type: Boolean, default: true },
    inApp: { type: Boolean, default: true },
    taskDeadlines: { type: Boolean, default: true },
    dsaRevision: { type: Boolean, default: true },
    projectDeadlines: { type: Boolean, default: true },
    githubEvents: { type: Boolean, default: true },
    achievements: { type: Boolean, default: true },
    aiRecommendations: { type: Boolean, default: true },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 32,
      index: true,
    },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    avatarUrl: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 1000 },
    college: { type: String, default: '' },
    degree: { type: String, default: '' },
    branch: { type: String, default: '' },
    semester: { type: String, default: '' },
    languages: [{ type: String }],
    skillLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'beginner',
    },
    interests: [{ type: String }],
    careerGoal: { type: String, default: '' },
    preferredTechnologies: [{ type: String }],
    onboardingCompleted: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    refreshTokenHash: { type: String, select: false },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
    suspended: { type: Boolean, default: false },
    suspendedReason: { type: String, default: '' },
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    codingStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastCodingDate: { type: Date },
    theme: { type: String, enum: ['system', 'light', 'dark'], default: 'system' },
    dashboardWidgets: { type: [dashboardWidgetSchema], default: [] },
    privacy: { type: privacySchema, default: () => ({}) },
    notificationPrefs: { type: notificationPrefsSchema, default: () => ({}) },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

userSchema.index({ createdAt: -1 });
userSchema.index({ name: 'text', username: 'text', bio: 'text' });

export type IUser = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', userSchema);
