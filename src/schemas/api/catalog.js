import { z } from 'zod';
import { amountSchema, idSchema, isoDateTime, phoneSchema } from './common';

/** Public configuration and catalog (C7, C44, G3, G4, OQ-08, OQ-18, OQ-27). */

/*
 * The public catalog in the backend's shape (khan-api collection, live since 2026-12-03; P10).
 * The `{ success, data }` envelope is removed by the client. Lenient where the collection is
 * vague: extra fields pass through, and nullable fields accept null or absence.
 */
const text = z.string().nullish();

export const categorySchema = z
  .object({ id: idSchema, name: z.string().min(1), description: text })
  .passthrough();

export const categoryListSchema = z.array(categorySchema);

export const toolImageSchema = z
  .object({ id: idSchema, imageUrl: z.string().min(1), isPrimary: z.boolean().optional() })
  .passthrough();

export const toolCardSchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    categoryId: idSchema.nullish(),
    category: z.object({ id: idSchema, name: z.string() }).passthrough().nullish(),
    hourlyPrice: amountSchema,
    dailyPrice: amountSchema,
    /** Sent in the list too (khan-api, 2026-12-03); the card shows it as refundable. */
    depositAmount: amountSchema.nullish(),
    images: z.array(toolImageSchema).nullish(),
    /**
     * OQ-37: the tool's status now, computed by the server (khan-api, live 2026-12-04). Only
     * AVAILABLE has been seen, so any string passes and the mapper keeps the known ones.
     * `availableAt`: when a rented tool frees up, if the backend adds it (asked 2026-12-04).
     */
    availabilityStatus: z.string().nullish(),
    availableAt: isoDateTime.nullish(),
    /** Copies free right now (not rented, not held in a cart), and copies held in carts. */
    availableCount: z.number().int().min(0).nullish(),
    inCartCount: z.number().int().min(0).nullish(),
  })
  .passthrough();

/** GET /tools?search&categoryId&page&limit → { items, total, totalPages }. */
export const toolListSchema = z.object({
  items: z.array(toolCardSchema),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});

/**
 * GET /tools/:id. No per-tool protection fee: protection is a percentage of the rent
 * (PROTECTION_FEE_PERCENT, OQ-46). The safety video is an uploaded file path (OQ-41).
 */
export const toolDetailsSchema = toolCardSchema.extend({
  description: text,
  depositAmount: amountSchema,
  safetyVideoUrl: text,
  consultPhone: phoneSchema.nullish(),
  /** C7: the name in «Khan API — Full» (2026-12-03). Any phone form the backend stores. */
  consultationPhone: z.string().nullish(),
  /** The packages that contain this tool (live GET /tools/:id, 2026-12-04). */
  packageTools: z
    .array(
      z
        .object({
          quantity: z.number().int().positive().nullish(),
          package: z
            .object({ id: idSchema, name: z.string().min(1) })
            .passthrough()
            .nullish(),
        })
        .passthrough(),
    )
    .nullish(),
});

/** GET /packages (a plain array) and /packages/:id. Each tool carries a quantity (OQ-40). */
export const packageSchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    description: text,
    imageUrl: text,
    hourlyPrice: amountSchema,
    dailyPrice: amountSchema,
    packageTools: z
      .array(
        z
          .object({
            quantity: z.number().int().positive().nullish(),
            tool: z
              .object({
                id: idSchema,
                name: z.string().min(1),
                images: z.array(toolImageSchema).nullish(),
              })
              .passthrough(),
          })
          .passthrough(),
      )
      .min(1),
  })
  .passthrough();

export const packageListSchema = z.array(packageSchema);
