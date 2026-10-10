export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const Errors = {
  badRequest: (message: string, details?: unknown) => new AppError(message, 400, 'BAD_REQUEST', details),
  unauthorized: (message = 'Unauthorized') => new AppError(message, 401, 'UNAUTHORIZED'),
  forbidden: (message = 'Forbidden') => new AppError(message, 403, 'FORBIDDEN'),
  notFound: (message = 'Resource not found') => new AppError(message, 404, 'RESOURCE_NOT_FOUND'),
  conflict: (message: string) => new AppError(message, 409, 'CONFLICT'),
  tooMany: (message = 'Too many requests') => new AppError(message, 429, 'RATE_LIMITED'),
  validation: (message: string, details?: unknown) => new AppError(message, 422, 'VALIDATION_ERROR', details),
};
