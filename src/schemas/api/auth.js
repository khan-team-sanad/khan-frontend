import { z } from 'zod';
import { ROLES } from '@/constants/roles';
import { OTP_PURPOSE } from '@/constants/otpPurpose';
import { enumOf, idSchema, isoDateTime, phoneSchema } from './common';

/** Auth and account (C43, C67, C68, G1, G2, G11). */

export const userSchema = z.object({
  id: idSchema,
  phone: phoneSchema,
  fullName: z.string().nullable(),
  role: enumOf(ROLES),
  createdAt: isoDateTime.optional(),
});

export const otpRequestBodySchema = z.object({
  phone: phoneSchema,
  purpose: enumOf(OTP_PURPOSE),
});

export const otpVerifyBodySchema = z.object({
  phone: phoneSchema,
  code: z.string().regex(/^\d{4,8}$/),
  purpose: enumOf(OTP_PURPOSE),
});

export const otpVerifyResponseSchema = z.object({
  otpToken: z.string().min(1),
});

export const registerBodySchema = z.object({
  otpToken: z.string().min(1),
  password: z.string().min(8),
  fullName: z.string().max(100).optional(),
});

export const loginBodySchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1),
});

export const authResponseSchema = z.object({
  token: z.string().min(1),
  user: userSchema,
});

export const passwordResetBodySchema = z.object({
  otpToken: z.string().min(1),
  password: z.string().min(8),
});

export const mePatchBodySchema = z.object({
  fullName: z.string().max(100).nullable(),
});
