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

/** Syrian mobile number as stored (C67). */
export const phoneSchema = z.string().regex(/^09\d{8}$/);

/** Builds a strict enum schema from a constants/ enum (OQ-21). */
export function enumOf(constEnum) {
  return z.enum(constEnum.values);
}
