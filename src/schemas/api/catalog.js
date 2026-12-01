import { z } from 'zod';
import { amountSchema, idSchema, locationSchema, pagedSchema, phoneSchema } from './common';

/** Public configuration and catalog (C7, C44, G3, G4, OQ-08, OQ-18, OQ-27). */

export const configPublicSchema = z.object({
  customerCancelWindowMinutes: z.number().int().positive(),
  hq: locationSchema,
  consultPhone: phoneSchema.nullish(),
  maxAdvanceDays: z.number().int().positive().nullish(),
  minLeadMinutes: z.number().int().nonnegative().nullish(),
  maxDuration: z
    .object({ HOUR: z.number().int().positive(), DAY: z.number().int().positive() })
    .nullish(),
});

export const categorySchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  description: z.string().nullable(),
});

export const categoryListSchema = z.array(categorySchema);

export const toolCardSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  categoryId: idSchema,
  primaryImageUrl: z.string().nullable(),
  hourlyPrice: amountSchema,
  dailyPrice: amountSchema,
});

export const toolListSchema = pagedSchema(toolCardSchema);

export const toolImageSchema = z.object({
  id: idSchema,
  url: z.string().min(1),
  isPrimary: z.boolean(),
});

export const toolDetailsSchema = toolCardSchema.extend({
  description: z.string().nullable(),
  images: z.array(toolImageSchema),
  depositAmount: amountSchema,
  protectionFee: amountSchema,
  safetyVideoUrl: z.string().url().nullable(),
  consultPhone: phoneSchema.nullish(),
});

export const packageSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  hourlyPrice: amountSchema,
  dailyPrice: amountSchema,
  tools: z.array(z.object({ id: idSchema, name: z.string().min(1) })).min(1),
});

export const packageListSchema = pagedSchema(packageSchema);
