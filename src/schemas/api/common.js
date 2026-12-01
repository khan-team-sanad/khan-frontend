import { z } from 'zod';

/**
 * Shared contract primitives (docs/api-contract.md §1). Mappers parse every response with
 * these schemas (R2); a mismatch surfaces as ApiError(INVALID_RESPONSE).
 */

/** Ids are integers in the ERD; strings are accepted in case the backend uses UUIDs. */
export const idSchema = z.union([z.number().int(), z.string().min(1)]);

/** ISO 8601 date-time with an explicit offset or Z (§6.1). */
export const isoDateTime = z.iso.datetime({ offset: true });

/** A computed line amount: kept exact by the server, may have decimals (C33). */
export const amountSchema = z.number().finite();

/** A cash amount (a Payment, or what is paid at handover): integer multiple of 5 (C32, C33). */
export const cashAmountSchema = z
  .number()
  .int()
  .refine((v) => v % 5 === 0, { error: 'cash amount must be a multiple of 5' });

/** Syrian mobile number as stored (C67). */
export const phoneSchema = z.string().regex(/^09\d{8}$/);

/** Integer percentage 0–100 (C65). */
export const percentSchema = z.number().int().min(0).max(100);

export const geoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const locationSchema = geoPointSchema.extend({
  addressText: z.string().min(1),
});

/** Error body (§6.1). */
export const errorBodySchema = z.object({
  code: z.string().min(1),
  message: z.string().optional(),
  fields: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  retryAfterSeconds: z.number().int().nonnegative().optional(),
});

/** Paged list envelope (§6.1). */
export function pagedSchema(item) {
  return z.object({
    items: z.array(item),
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1),
    total: z.number().int().min(0),
  });
}

/** Builds a strict enum schema from a constants/ enum (OQ-21). */
export function enumOf(constEnum) {
  return z.enum(constEnum.values);
}
