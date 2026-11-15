import { z } from 'zod';
import { User } from '../models/User.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import { Errors } from '../utils/errors.js';
import {
  generateToken,
  hashPassword,
  hashToken,
  signAccessToken,
  signRefreshToken,
  validatePasswordPolicy,
  verifyPassword,
  verifyToken,
} from '../utils/auth.js';
import { getEmailProvider } from '../integrations/email/index.js';
import { env } from '../config/env.js';
import { buildRoadmapForGoal, logActivity, logAudit } from './common.js';

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(255),
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores'),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

export const onboardingSchema = z.object({
  name: z.string().min(2).max(100),
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/),
  avatarUrl: z.string().optional(),
  college: z.string().optional(),
  degree: z.string().optional(),
  branch: z.string().optional(),
  semester: z.string().optional(),
  languages: z.array(z.string()).default([]),
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).default('beginner'),
  interests: z.array(z.string()).default([]),
  careerGoal: z.string().min(1),
  preferredTechnologies: z.array(z.string()).default([]),
});

const DEFAULT_WIDGETS = [
  'today_tasks',
  'coding_streak',
  'dsa_progress',
  'active_projects',
  'upcoming_deadlines',
  'github_activity',
  'learning_progress',
  'recent_notes',
  'recent_snippets',
  'bookmarks',
  'productivity',
  'ai_recommendations',
].map((id, order) => ({ id, enabled: true, order }));

function publicUser(user: InstanceType<typeof User>) {
  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    username: user.username,
    role: user.role,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    college: user.college,
    degree: user.degree,
    branch: user.branch,
    semester: user.semester,
    languages: user.languages,
    skillLevel: user.skillLevel,
    interests: user.interests,
    careerGoal: user.careerGoal,
    preferredTechnologies: user.preferredTechnologies,
    onboardingCompleted: user.onboardingCompleted,
    emailVerified: user.emailVerified,
    xp: user.xp,
    level: user.level,
    codingStreak: user.codingStreak,
    longestStreak: user.longestStreak,
    theme: user.theme,
    dashboardWidgets: user.dashboardWidgets,
    privacy: user.privacy,
    notificationPrefs: user.notificationPrefs,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: z.infer<typeof registerSchema>, meta?: { ip?: string; ua?: string }) {
  if (!validatePasswordPolicy(input.password)) {
    throw Errors.validation(
      'Password must be 8–128 chars and include upper, lower, number, and special character',
    );
  }

  const existing = await User.findOne({
    $or: [{ email: input.email.toLowerCase() }, { username: input.username.toLowerCase() }],
  });
  if (existing) throw Errors.conflict('Email or username already in use');

  const emailVerificationToken = generateToken();
  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    username: input.username.toLowerCase(),
    passwordHash: await hashPassword(input.password),
    emailVerificationToken: hashToken(emailVerificationToken),
    emailVerificationExpires: new Date(Date.now() + 1000 * 60 * 60 * 24),
    dashboardWidgets: DEFAULT_WIDGETS,
  });

  const email = getEmailProvider();
  await email.send({
    to: user.email,
    subject: 'Verify your DevDesk email',
    html: `<p>Welcome to DevDesk.</p><p>Verify: ${env.APP_URL}/verify-email?token=${emailVerificationToken}</p>`,
    text: `Verify your email: ${env.APP_URL}/verify-email?token=${emailVerificationToken}`,
  });

  await logAudit({ userId: user._id, action: 'auth.register', ip: meta?.ip, userAgent: meta?.ua });
  await logActivity({ userId: user._id, type: 'other', title: 'Joined DevDesk' });

  return { user: publicUser(user), emailVerificationToken: env.NODE_ENV === 'test' ? emailVerificationToken : undefined };
}

export async function loginUser(
  input: z.infer<typeof loginSchema>,
  meta?: { ip?: string; ua?: string },
) {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select(
    '+passwordHash +refreshTokenHash',
  );
  if (!user) throw Errors.unauthorized('Invalid email or password');

  if (user.lockUntil && user.lockUntil > new Date()) {
    throw Errors.tooMany('Account temporarily locked due to failed login attempts');
  }
  if (user.suspended) throw Errors.forbidden('Account suspended');
  if (!user.emailVerified) {
    throw Errors.forbidden(
        'Please verify your email address before logging in.',
    );
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    user.loginAttempts += 1;
    if (user.loginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
      user.loginAttempts = 0;
    }
    await user.save();
    throw Errors.unauthorized('Invalid email or password');
  }

  user.loginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();

  const accessToken = signAccessToken({ sub: String(user._id), role: user.role as 'user' | 'admin' });
  const refreshToken = signRefreshToken({ sub: String(user._id), role: user.role as 'user' | 'admin' });
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  await logAudit({ userId: user._id, action: 'auth.login', ip: meta?.ip, userAgent: meta?.ua });
  await logActivity({ userId: user._id, type: 'login', title: 'Logged in' });

  return { user: publicUser(user), accessToken, refreshToken };
}

export async function refreshSession(refreshToken: string) {
  const payload = verifyToken(refreshToken);
  if (payload.type !== 'refresh') throw Errors.unauthorized('Invalid refresh token');
  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw Errors.unauthorized('Invalid refresh token');
  }
  const accessToken = signAccessToken({ sub: String(user._id), role: user.role as 'user' | 'admin' });
  const nextRefresh = signRefreshToken({ sub: String(user._id), role: user.role as 'user' | 'admin' });
  user.refreshTokenHash = hashToken(nextRefresh);
  await user.save();
  return { accessToken, refreshToken: nextRefresh, user: publicUser(user) };
}

export async function logoutUser(userId: string, meta?: { ip?: string; ua?: string }) {
  await User.findByIdAndUpdate(userId, { $unset: { refreshTokenHash: 1 } });
  await logAudit({ userId, action: 'auth.logout', ip: meta?.ip, userAgent: meta?.ua });
}

export async function forgotPassword(email: string) {
  const user = await User.findOne({ email: email.toLowerCase() });
  // Always succeed to avoid account enumeration
  if (!user) return { sent: true };

  const token = generateToken();
  user.passwordResetToken = hashToken(token);
  user.passwordResetExpires = new Date(Date.now() + 1000 * 60 * 30);
  await user.save();

  await getEmailProvider().send({
    to: user.email,
    subject: 'Reset your DevDesk password',
    html: `<p>Reset link: ${env.APP_URL}/reset-password?token=${token}</p>`,
    text: `Reset: ${env.APP_URL}/reset-password?token=${token}`,
  });

  await logAudit({ userId: user._id, action: 'auth.forgot_password' });
  return { sent: true, token: env.NODE_ENV === 'test' ? token : undefined };
}

export async function resetPassword(token: string, password: string) {
  if (!validatePasswordPolicy(password)) {
    throw Errors.validation(
      'Password must be 8–128 chars and include upper, lower, number, and special character',
    );
  }
  const user = await User.findOne({
    passwordResetToken: hashToken(token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires +passwordHash');
  if (!user) throw Errors.badRequest('Invalid or expired reset token');

  user.passwordHash = await hashPassword(password);
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokenHash = undefined;
  await user.save();
  await logAudit({ userId: user._id, action: 'auth.password_reset' });
  return { reset: true };
}

export async function verifyEmail(token: string) {
  const user = await User.findOne({
    emailVerificationToken: hashToken(token),
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');
  if (!user) throw Errors.badRequest('Invalid or expired verification token');
  user.emailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();
  return { verified: true };
}

export async function completeOnboarding(userId: string, input: z.infer<typeof onboardingSchema>) {
  const usernameTaken = await User.findOne({
    username: input.username.toLowerCase(),
    _id: { $ne: userId },
  });
  if (usernameTaken) throw Errors.conflict('Username already taken');

  const user = await User.findByIdAndUpdate(
    userId,
    {
      ...input,
      username: input.username.toLowerCase(),
      onboardingCompleted: true,
    },
    { new: true },
  );
  if (!user) throw Errors.notFound('User not found');

  const existingRoadmap = await LearningRoadmap.findOne({ userId, isActive: true });
  if (!existingRoadmap) {
    await LearningRoadmap.create({ userId, ...buildRoadmapForGoal(input.careerGoal) });
  }

  await logActivity({ userId, type: 'other', title: 'Completed onboarding' });
  return publicUser(user);
}

export async function getMe(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw Errors.notFound('User not found');
  return publicUser(user);
}

export { publicUser };
