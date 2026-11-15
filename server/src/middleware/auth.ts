import type { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { Errors } from '../utils/errors.js';
import { verifyToken } from '../utils/auth.js';
import { User } from '../models/User.js';

export type AuthedRequest = Request & {
  user?: {
    id: string;
    role: 'user' | 'admin';
    email: string;
    username: string;
  };
  requestId?: string;
};

export async function authenticate(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    const cookieToken = (req as Request & { cookies?: Record<string, string> }).cookies?.accessToken;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : cookieToken;
    if (!token) throw Errors.unauthorized('Authentication required');

    const payload = verifyToken(token);
    if (payload.type !== 'access') throw Errors.unauthorized('Invalid token type');

    const user = await User.findById(payload.sub).select('email username role suspended');
    if (!user) throw Errors.unauthorized('User not found');
    if (user.suspended) throw Errors.forbidden('Account suspended');

    req.user = {
      id: String(user._id),
      role: user.role as 'user' | 'admin',
      email: user.email,
      username: user.username,
    };
    next();
  } catch (error) {
    next(error instanceof Error && 'statusCode' in error ? error : Errors.unauthorized('Invalid or expired token'));
  }
}

export function optionalAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const cookieToken = (req as Request & { cookies?: Record<string, string> }).cookies?.accessToken;
  if (!header && !cookieToken) return next();
  return authenticate(req, res, next);
}

export function requireRole(...roles: Array<'user' | 'admin'>) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(Errors.unauthorized());
    if (!roles.includes(req.user.role)) return next(Errors.forbidden('Insufficient permissions'));
    return next();
  };
}

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(Errors.validation('Invalid request body', result.error.flatten()));
    }
    req.body = result.data;
    return next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(Errors.validation('Invalid query parameters', result.error.flatten()));
    }
    (req as Request & { validatedQuery: T }).validatedQuery = result.data;
    return next();
  };
}
export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      return next(
          Errors.validation(
              'Invalid route parameters',
              result.error.flatten(),
          ),
      );
    }

    Object.assign(req.params, result.data);

    return next();
  };
}
