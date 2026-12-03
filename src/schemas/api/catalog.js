import { z } from 'zod';
import { TOOL_AVAILABILITY } from '@/constants/toolAvailability';
import {
  amountSchema,
  enumOf,
  idSchema,
  isoDateTime,
  locationSchema,
  pagedSchema,
  phoneSchema,
} from './common';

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

/** OQ-37: the tool's status now, computed by the server. Optional until the backend confirms. */
export const toolAvailabilitySchema = z.object({
  status: enumOf(TOOL_AVAILABILITY),
  availableAt: isoDateTime.nullish(),
});

export const toolCardSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  categoryId: idSchema,
  primaryImageUrl: z.string().nullable(),
  hourlyPrice: amountSchema,
  dailyPrice: amountSchema,
  availability: toolAvailabilitySchema.nullish(),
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
  /** `imageUrl`: the tool's primary image, optional (the backend sends tool.images, P10). */
  tools: z
    .array(z.object({ id: idSchema, name: z.string().min(1), imageUrl: z.string().nullish() }))
    .min(1),
});

export const packageListSchema = pagedSchema(packageSchema);
