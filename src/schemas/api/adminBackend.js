import { z } from 'zod';
import { TOOL_UNIT_STATUS } from '@/constants/toolUnitStatus';
import { amountSchema, enumOf, idSchema } from './common';

/**
 * The backend's admin dashboard contract (khan-api Postman collection, 2026-12-02,
 * folder «4. Admin Dashboard»). The `{ success, data }` envelope is removed by the client.
 * The collection describes fields in prose, so these schemas are lenient where it is vague:
 * optional extras pass through, and nullable fields accept null or absence.
 */

const int = z.number().int();
const text = z.string().nullish();
const when = z.string().nullish();

export const beCategorySchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    description: text,
    _count: z.object({ tools: int.optional() }).partial().nullish(),
    toolCount: int.nullish(),
  })
  .passthrough();

export const beCategoryListSchema = z.array(beCategorySchema);

export const beImageSchema = z
  .object({ id: idSchema, imageUrl: z.string().min(1), isPrimary: z.boolean().optional() })
  .passthrough();

export const bePersonSchema = z
  .object({
    id: idSchema,
    firstName: text,
    lastName: text,
    fullName: text,
    phone: text,
  })
  .passthrough();

export const beUnitSchema = z
  .object({
    id: idSchema,
    code: z.string().min(1),
    status: enumOf(TOOL_UNIT_STATUS),
    ownerId: idSchema.nullish(),
    ownerCommissionRate: int.nullish(),
    owner: bePersonSchema.nullish(),
    toolId: idSchema.nullish(),
    tool: z.object({ id: idSchema, name: z.string() }).passthrough().nullish(),
    createdAt: when,
  })
  .passthrough();

export const beUnitListSchema = z.array(beUnitSchema);

/** List row: catalog fields + isActive, createdAt, _count.units. */
export const beToolRowSchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    description: text,
    hourlyPrice: amountSchema,
    dailyPrice: amountSchema,
    depositAmount: amountSchema,
    technicianFee: amountSchema.nullish(),
    categoryId: idSchema.nullish(),
    category: z.object({ id: idSchema, name: z.string() }).passthrough().nullish(),
    images: z.array(beImageSchema).nullish(),
    isActive: z.boolean().optional(),
    safetyVideoUrl: text,
    createdAt: when,
    updatedAt: when,
    _count: z.object({ units: int.optional() }).partial().nullish(),
  })
  .passthrough();

export const beToolListSchema = z
  .object({
    items: z.array(beToolRowSchema),
    total: int.min(0),
    totalPages: int.min(0).optional(),
  })
  .passthrough();

/** Full admin view: all images, units and the packages that include the tool. */
export const beToolSchema = beToolRowSchema.extend({
  units: z.array(beUnitSchema).nullish(),
});

export const beToolToggleSchema = z.object({ id: idSchema, isActive: z.boolean() }).passthrough();

export const beSafetyVideoSchema = z
  .object({ id: idSchema, safetyVideoUrl: z.string().min(1) })
  .passthrough();

export const beImageListSchema = z.array(beImageSchema);

export const bePackageSchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    description: text,
    imageUrl: text,
    hourlyPrice: amountSchema,
    dailyPrice: amountSchema,
    isActive: z.boolean().optional(),
    packageTools: z
      .array(
        z
          .object({
            quantity: int.min(1).nullish(),
            toolId: idSchema.nullish(),
            tool: z
              .object({ id: idSchema, name: z.string(), isActive: z.boolean().optional() })
              .passthrough()
              .nullish(),
          })
          .passthrough(),
      )
      .nullish(),
  })
  .passthrough();

export const bePackageListSchema = z.array(bePackageSchema);

export const beAdminUserSchema = z
  .object({
    id: idSchema,
    phone: z.string().min(1),
    firstName: text,
    lastName: text,
    fullName: text,
    role: z.string().min(1),
    status: text,
    isBanned: z.boolean().optional(),
    noShowCount: int.nullish(),
    createdAt: when,
  })
  .passthrough();

export const beAdminUserListSchema = z.array(beAdminUserSchema);

/** A setting row. The list may come as rows or as a { KEY: value } map. */
export const beSettingSchema = z
  .object({
    key: z.string().min(1),
    value: z.union([z.number(), z.string()]),
    updatedAt: when,
  })
  .passthrough();

export const beSettingsSchema = z.union([
  z.array(beSettingSchema),
  z.record(z.string(), z.union([z.number(), z.string(), beSettingSchema])),
]);

// ── Request bodies (documentation and the contract test) ────────────────────────────────

export const beCategoryBodySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).nullish(),
});

export const beToolPatchBodySchema = z
  .object({
    name: z.string().min(1),
    description: z.string().nullable(),
    categoryId: idSchema,
    hourlyPrice: int.min(0),
    dailyPrice: int.min(0),
    depositAmount: int.min(0),
    technicianFee: int.min(0),
    isActive: z.boolean(),
  })
  .partial();

export const beUnitCreateBodySchema = z.object({
  toolId: idSchema,
  code: z.string().min(1).max(50),
  ownerId: idSchema.nullish(),
  ownerCommissionRate: int.min(0).max(100).nullish(),
});

export const beUnitPatchBodySchema = z
  .object({ code: z.string().min(1).max(50), ownerCommissionRate: int.min(0).max(100) })
  .partial();

export const bePackageToolBodySchema = z.object({
  toolId: idSchema,
  quantity: int.min(1).optional(),
});

export const beStaffCreateBodySchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(1),
  password: z.string().min(8),
  role: z.enum(['OWNER', 'TECHNICIAN', 'ADMIN']),
});

export const beSettingBodySchema = z.object({ value: int.min(0) });
