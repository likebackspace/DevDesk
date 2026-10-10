import type { Response } from 'express';

export function success<T>(res: Response, data: T, message = 'Operation successful', status = 200) {
  return res.status(status).json({ success: true, data, message });
}

export function created<T>(res: Response, data: T, message = 'Created successfully') {
  return success(res, data, message, 201);
}

export function paginated<T>(
  res: Response,
  items: T[],
  meta: { page: number; limit: number; total: number },
  message = 'Operation successful',
) {
  return res.status(200).json({
    success: true,
    data: items,
    meta: {
      ...meta,
      totalPages: Math.ceil(meta.total / meta.limit) || 1,
    },
    message,
  });
}
