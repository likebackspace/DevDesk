import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, success } from '../utils/apiResponse.js';
import { authenticate, type AuthedRequest, validateBody } from '../middleware/auth.js';
import {
  completeOnboarding,
  forgotPassword,
  forgotPasswordSchema,
  getMe,
  loginSchema,
  loginUser,
  logoutUser,
  onboardingSchema,
  refreshSession,
  registerSchema,
  registerUser,
  resetPassword,
  resetPasswordSchema,
  verifyEmail,
} from '../services/authService.js';
import { Errors } from '../utils/errors.js';
import { z } from 'zod';

const authLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many auth attempts' } },
});

export const authRouter = Router();

function setAuthCookies(res: import('express').Response, accessToken: string, refreshToken: string) {
  const common = {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none',
    path: '/',
  };
  res.cookie('accessToken', accessToken, { ...common, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...common, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

authRouter.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const result = await registerUser(req.body, { ip: req.ip, ua: req.get('user-agent') || undefined });
    const login = await loginUser(
      { email: req.body.email, password: req.body.password },
      { ip: req.ip, ua: req.get('user-agent') || undefined },
    );
    setAuthCookies(res, login.accessToken, login.refreshToken);
    return created(res, { ...result, ...login }, 'Registered successfully');
  }),
);

authRouter.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const result = await loginUser(req.body, { ip: req.ip, ua: req.get('user-agent') || undefined });
    setAuthCookies(res, result.accessToken, result.refreshToken);
    return success(res, result, 'Logged in successfully');
  }),
);

authRouter.post(
  '/logout',
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    await logoutUser(req.user!.id, { ip: req.ip, ua: req.get('user-agent') || undefined });
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    return success(res, { loggedOut: true }, 'Logged out');
  }),
);

authRouter.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const token = req.body?.refreshToken || req.cookies?.refreshToken;
    if (!token) throw Errors.unauthorized('Refresh token required');
    const result = await refreshSession(token);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    return success(res, result, 'Session refreshed');
  }),
);

authRouter.get(
  '/me',
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const user = await getMe(req.user!.id);
    return success(res, { user });
  }),
);

authRouter.post(
  '/forgot-password',
  authLimiter,
  validateBody(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    const result = await forgotPassword(req.body.email);
    return success(res, result, 'If that email exists, a reset link was sent');
  }),
);

authRouter.post(
  '/reset-password',
  authLimiter,
  validateBody(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const result = await resetPassword(req.body.token, req.body.password);
    return success(res, result, 'Password reset successful');
  }),
);

authRouter.post(
  '/verify-email',
  validateBody(z.object({ token: z.string().min(10) })),
  asyncHandler(async (req, res) => {
    const result = await verifyEmail(req.body.token);
    return success(res, result, 'Email verified');
  }),
);

authRouter.post(
  '/onboarding',
  authenticate,
  validateBody(onboardingSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const user = await completeOnboarding(req.user!.id, req.body);
    return success(res, { user }, 'Onboarding completed');
  }),
);
