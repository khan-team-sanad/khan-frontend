import { z } from 'zod';
import { ROLES } from '@/constants/roles';
import { enumOf, idSchema, isoDateTime, phoneSchema } from './common';

/**
 * Auth and account, on the backend's contract (P10, contract-diff.md §2 auth).
 * The collection shows requests only, so the response schemas are deliberately lenient
 * (OQ-44): a `data` envelope is accepted, the user may come as fullName or as
 * firstName + lastName, and the phone may be +963… . Unknown extra fields pass through.
 */

/** Some NestJS APIs wrap bodies as { data: … }; the collection's scripts read `res.data || res`. */
export function unwrap(body) {
  return body && typeof body === 'object' && 'data' in body && body.data ? body.data : body;
}

export const backendUserSchema = z
  .object({
    id: idSchema,
    phone: z.string().min(1),
    fullName: z.string().nullish(),
    firstName: z.string().nullish(),
    lastName: z.string().nullish(),
    role: z.string().min(1),
    createdAt: isoDateTime.or(z.string()).optional(),
  })
  .passthrough();

/** Our own user shape (the admin endpoints, still on the mock server, extend it). */
export const userSchema = z.object({
  id: idSchema,
  phone: phoneSchema,
  fullName: z.string().nullable(),
  role: enumOf(ROLES),
  createdAt: isoDateTime.optional(),
});

export const authTokensSchema = z
  .object({
    accessToken: z.string().min(1).optional(),
    token: z.string().min(1).optional(),
    refreshToken: z.string().min(1).nullish(),
    user: backendUserSchema.nullish(),
  })
  .passthrough()
  .refine((v) => v.accessToken || v.token, { message: 'missing accessToken' });

export const registerBodySchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string(),
  password: z.string().min(8),
});

export const verifyOtpBodySchema = z.object({
  phone: z.string(),
  otp: z.string().regex(/^\d{6}$/),
});

export const resetPasswordBodySchema = z.object({
  phone: z.string(),
  otp: z.string().regex(/^\d{6}$/),
  newPassword: z.string().min(8),
});

export const loginBodySchema = z.object({
  phone: z.string(),
  password: z.string().min(1),
});

export const mePatchBodySchema = z.object({
  fullName: z.string().max(100).nullable(),
});
