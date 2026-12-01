import { ApiError, ERROR_CODE } from '../errors';

/**
 * Every response passes through a mapper that starts with schema.parse() (R2).
 * A contract mismatch becomes an ApiError(INVALID_RESPONSE) instead of a crash
 * deep inside a component.
 *
 * @template T
 * @param {import('zod').ZodType<T>} schema
 * @param {unknown} data
 * @param {string} name for diagnostics
 * @returns {T}
 */
export function parseResponse(schema, data, name = 'response') {
  const result = schema.safeParse(data);
  if (!result.success) {
    if (import.meta.env.DEV) {
      console.error(`[contract] ${name} does not match its schema`, result.error.issues, data);
    }
    throw new ApiError({
      status: 0,
      code: ERROR_CODE.INVALID_RESPONSE,
      details: { name, issues: result.error.issues },
    });
  }
  return result.data;
}
