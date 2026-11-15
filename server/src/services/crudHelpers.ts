import { z } from 'zod';
import type { FilterQuery } from 'mongoose';
import { Errors } from '../utils/errors.js';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  q: z.string().trim().max(100).optional(),

  sort: z
      .string()
      .regex(/^-?[a-zA-Z][a-zA-Z0-9]*$/)
      .optional(),
});
export function parsePagination(query: Record<string, unknown>) {
  const result = paginationSchema.safeParse(query);

  if (!result.success) {
    throw Errors.validation(
        'Invalid pagination parameters',
        result.error.flatten(),
    );
  }

  return result.data;
}

type OwnedModel = {
  find: (filter: FilterQuery<unknown>) => {
    sort: (spec: Record<string, 1 | -1>) => {
      skip: (n: number) => {
        limit: (n: number) => { lean: () => Promise<unknown[]> };
      };
    };
  };
  countDocuments: (filter: FilterQuery<unknown>) => Promise<number>;
  findOne: (filter: FilterQuery<unknown>) => Promise<unknown>;
  findOneAndDelete: (filter: FilterQuery<unknown>) => Promise<unknown>;
};

export async function listOwned(
    model: OwnedModel,
    userId: string,
    query: Record<string, unknown>,
    searchFields: string[] = [],
    extraFilter: FilterQuery<unknown> = {},
    allowedSortFields: string[] = ['createdAt', 'updatedAt'],
)  {
  const { page, limit, q, sort } = parsePagination(query);
  if (sort) {
    const sortField = sort.startsWith('-') ? sort.slice(1) : sort;

    if (!allowedSortFields.includes(sortField)) {
      throw Errors.validation('Unsupported sort field', {
        allowedSortFields,
      });
    }
  }
  const filter: FilterQuery<unknown> = { userId, ...extraFilter };

  if (q && searchFields.length) {
    Object.assign(filter, {
      $or: searchFields.map((field) => ({ [field]: { $regex: q, $options: 'i' } })),
    });
  }

  const sortSpec = sort ? { [sort.replace('-', '')]: sort.startsWith('-') ? -1 : 1 } : { updatedAt: -1 };
  const [items, total] = await Promise.all([
    model
      .find(filter)
      .sort(sortSpec as Record<string, 1 | -1>)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    model.countDocuments(filter),
  ]);

  return { items, page, limit, total };
}

export async function getOwnedOrThrow(
  model: { findOne: (filter: FilterQuery<unknown>) => Promise<any> },
  id: string,
  userId: string,
): Promise<any> {
  const doc = await model.findOne({ _id: id, userId });
  if (!doc) throw Errors.notFound();
  return doc;
}

export async function deleteOwnedOrThrow(
  model: { findOneAndDelete: (filter: FilterQuery<unknown>) => Promise<any> },
  id: string,
  userId: string,
): Promise<any> {
  const doc = await model.findOneAndDelete({ _id: id, userId });
  if (!doc) throw Errors.notFound();
  return doc;
}
