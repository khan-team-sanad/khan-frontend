import { z } from 'zod';
import { BOOKING_STATUS } from '@/constants/bookingStatus';
import { ADMIN_CANCEL_REASONS } from '@/constants/cancelReason';
import { DAMAGE_LEVEL } from '@/constants/damageLevel';
import { ROLES } from '@/constants/roles';
import { TECHNICIAN_REQUEST_STATUS } from '@/constants/technicianRequestStatus';
import { TOOL_UNIT_STATUS } from '@/constants/toolUnitStatus';
import { EARNING_STATUS } from '@/constants/earningStatus';
import {
  amountSchema,
  cashAmountSchema,
  enumOf,
  idSchema,
  isoDateTime,
  pagedSchema,
  percentSchema,
  phoneSchema,
} from './common';
import { bookingSchema, bookingSummarySchema } from './booking';
import { userSchema } from './auth';

/** Admin operations and management (P6, P7). */

const customerRefSchema = z.object({
  id: idSchema,
  fullName: z.string().nullable(),
  phone: phoneSchema,
});

/** Admin booking = customer booking + who booked it. */
export const adminBookingSchema = bookingSchema.extend({
  customer: customerRefSchema,
  items: z.array(
    bookingSchema.shape.items.element.extend({
      unitId: idSchema.nullish(),
      handoverImageUrl: z.string().nullish(),
      handoverNotes: z.string().nullish(),
      returnImageUrl: z.string().nullish(),
      returnNotes: z.string().nullish(),
    }),
  ),
});

export const adminBookingRowSchema = bookingSummarySchema.extend({
  customer: customerRefSchema,
  deliveryMethod: z.string(),
  returnMethod: z.string(),
});

export const adminBookingListSchema = pagedSchema(adminBookingRowSchema);

const dashboardEntrySchema = z.object({
  bookingId: idSchema,
  code: z.string().min(1),
  status: enumOf(BOOKING_STATUS),
  customerName: z.string().nullable(),
  customerPhone: phoneSchema,
  startTime: isoDateTime,
  endTime: isoDateTime,
  deliveryMethod: z.string(),
  returnMethod: z.string(),
  note: z.string().nullish(),
});

export const adminDashboardSchema = z.object({
  todayHandovers: z.array(dashboardEntrySchema),
  todayReturns: z.array(dashboardEntrySchema),
  overdue: z.array(dashboardEntrySchema),
  endingSoon: z.array(dashboardEntrySchema),
  affectedBookings: z.array(dashboardEntrySchema),
  unfulfilledTechRequests: z.array(
    z.object({
      requestId: idSchema,
      bookingId: idSchema,
      code: z.string().min(1),
      startTime: isoDateTime,
    }),
  ),
});

export const driverBodySchema = z.object({
  driverName: z.string().min(1).max(100),
  driverPhone: phoneSchema,
});

/** A Payment row the server will create or has created (C21). Type is open-ended (OQ-06). */
export const paymentLineSchema = z.object({
  type: z.string().min(1),
  amount: cashAmountSchema,
});

export const handoverPreviewBodySchema = z.object({
  items: z.array(z.object({ bookingItemId: idSchema, unitId: idSchema.optional() })).min(1),
});

export const handoverPreviewSchema = z.object({
  items: z.array(
    z.object({
      bookingItemId: idSchema,
      toolName: z.string().min(1),
      unitId: idSchema.nullish(),
      unitCode: z.string().nullish(),
      /** Present only when the admin may pick or swap the unit (OQ-01). */
      unitOptions: z.array(z.object({ id: idSchema, code: z.string().min(1) })).nullish(),
    }),
  ),
  payments: z.array(paymentLineSchema),
  payableAtHandover: cashAmountSchema,
});

/** OQ-26: confirmation, not an amount. */
export const handoverBodySchema = z.object({
  items: z
    .array(
      z.object({
        bookingItemId: idSchema,
        unitId: idSchema.optional(),
        imageId: idSchema,
        notes: z.string().max(1000).optional(),
      }),
    )
    .min(1),
  confirmCashReceived: z.literal(true),
});

export const returnPreviewBodySchema = z.object({
  items: z
    .array(
      z.object({
        bookingItemId: idSchema,
        actualReturnTime: isoDateTime,
        damageLevel: enumOf(DAMAGE_LEVEL),
      }),
    )
    .min(1),
});

export const returnPreviewSchema = z.object({
  items: z.array(
    z.object({
      bookingItemId: idSchema,
      toolName: z.string().min(1),
      actualReturnTime: isoDateTime,
      lateMinutes: z.number().int().min(0),
      lateFee: amountSchema,
      damageLevel: enumOf(DAMAGE_LEVEL),
      depositAmount: amountSchema,
      depositRefund: amountSchema,
    }),
  ),
  payments: z.array(paymentLineSchema),
  lateFeeToCollect: cashAmountSchema,
  depositToRefund: cashAmountSchema,
});

export const returnBodySchema = z.object({
  items: z
    .array(
      z.object({
        bookingItemId: idSchema,
        actualReturnTime: isoDateTime,
        damageLevel: enumOf(DAMAGE_LEVEL),
        imageId: idSchema,
        notes: z.string().max(1000).optional(),
      }),
    )
    .min(1),
  confirmSettlement: z.literal(true),
});

export const affectedBookingSchema = z.object({
  bookingId: idSchema,
  code: z.string().min(1),
  status: enumOf(BOOKING_STATUS),
  startTime: isoDateTime,
  endTime: isoDateTime,
  customerName: z.string().nullable(),
  customerPhone: phoneSchema,
});

export const returnResponseSchema = z.object({
  booking: adminBookingSchema,
  /** OQ-23: future bookings affected when a unit went to MAINTENANCE after MAJOR damage. */
  affectedBookings: z.array(affectedBookingSchema).optional(),
});

export const adminCancelBodySchema = z.object({
  reason: z.enum(ADMIN_CANCEL_REASONS),
});

export const adminTechRequestSchema = z.object({
  id: idSchema,
  bookingId: idSchema,
  bookingCode: z.string().min(1),
  status: enumOf(TECHNICIAN_REQUEST_STATUS),
  startTime: isoDateTime,
  technician: z
    .object({ id: idSchema, fullName: z.string().nullable(), phone: phoneSchema })
    .nullish(),
  technicianFee: amountSchema,
  commissionRateAtBooking: percentSchema,
  payoutAmount: cashAmountSchema.nullish(),
  paidOut: z.boolean(),
  acceptedAt: isoDateTime.nullish(),
  completedAt: isoDateTime.nullish(),
});

export const adminTechRequestListSchema = pagedSchema(adminTechRequestSchema);

export const paymentSchema = z.object({
  id: idSchema,
  bookingId: idSchema.nullish(),
  bookingCode: z.string().nullish(),
  recipientUserId: idSchema.nullish(),
  recipientName: z.string().nullish(),
  type: z.string().min(1),
  amount: cashAmountSchema,
  createdByAdminId: idSchema,
  createdByAdminName: z.string().nullish(),
  createdAt: isoDateTime,
});

export const paymentListSchema = pagedSchema(paymentSchema);

export const techPayoutResponseSchema = z.object({ payment: paymentSchema });

const moneyFieldSchema = cashAmountSchema.refine((v) => v >= 0, { error: 'must not be negative' });

export const adminToolSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  description: z.string().nullable(),
  categoryId: idSchema,
  hourlyPrice: moneyFieldSchema,
  dailyPrice: moneyFieldSchema,
  depositAmount: moneyFieldSchema,
  protectionFee: moneyFieldSchema,
  technicianFee: moneyFieldSchema,
  safetyVideoUrl: z.string().url().nullable(),
  isActive: z.boolean(),
  images: z.array(z.object({ id: idSchema, url: z.string().min(1), isPrimary: z.boolean() })),
  unitCount: z.number().int().min(0),
  ownerId: idSchema.nullish(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

export const adminToolListSchema = pagedSchema(adminToolSchema.omit({ images: true }));

export const adminToolBodySchema = adminToolSchema.pick({
  name: true,
  description: true,
  categoryId: true,
  hourlyPrice: true,
  dailyPrice: true,
  depositAmount: true,
  protectionFee: true,
  technicianFee: true,
  safetyVideoUrl: true,
  isActive: true,
});

export const unitSchema = z.object({
  id: idSchema,
  toolId: idSchema,
  code: z.string().min(1),
  status: enumOf(TOOL_UNIT_STATUS),
  ownerId: idSchema.nullable(),
  ownerName: z.string().nullish(),
  ownerCommissionRate: percentSchema.nullable(),
  createdAt: isoDateTime,
});

export const unitListSchema = z.array(unitSchema);

export const unitBodySchema = z.object({
  code: z.string().min(1).max(40),
  status: z.enum(['AVAILABLE', 'MAINTENANCE', 'LOST']),
  ownerId: idSchema.nullable(),
  ownerCommissionRate: percentSchema.nullable(),
});

export const affectedBookingListSchema = z.array(affectedBookingSchema);

export const adminPackageSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  hourlyPrice: moneyFieldSchema,
  dailyPrice: moneyFieldSchema,
  toolIds: z.array(idSchema).min(1),
});

export const adminPackageListSchema = z.array(adminPackageSchema);
export const adminPackageBodySchema = adminPackageSchema.omit({ id: true });

export const adminCategoryBodySchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().max(300).nullable(),
});

export const adminUserSchema = userSchema.extend({
  isBanned: z.boolean(),
  /** Computed by the server (OQ-05). */
  noShowCount: z.number().int().min(0),
  createdAt: isoDateTime,
});

export const adminUserListSchema = pagedSchema(adminUserSchema);

export const adminUserCreateBodySchema = z.object({
  phone: phoneSchema,
  fullName: z.string().min(1).max(100),
  role: z.enum([ROLES.OWNER, ROLES.TECHNICIAN]),
  password: z.string().min(8),
});

export const banBodySchema = z.object({ isBanned: z.boolean() });

export const adminEarningSchema = z.object({
  id: idSchema,
  ownerId: idSchema,
  ownerName: z.string().nullable(),
  bookingCode: z.string().min(1),
  toolName: z.string().min(1),
  unitCode: z.string().min(1),
  amount: amountSchema,
  commissionRateAtBooking: percentSchema,
  status: enumOf(EARNING_STATUS),
  createdAt: isoDateTime,
  paidAt: isoDateTime.nullish(),
});

export const adminEarningListSchema = pagedSchema(adminEarningSchema);

export const earningsPayoutBodySchema = z.object({
  earningIds: z.array(idSchema).min(1),
});

export const earningsPayoutResponseSchema = z.object({
  paidCount: z.number().int().min(1),
  payment: paymentSchema,
});

export const settingsSchema = z.object({
  technicianCommissionRate: percentSchema,
  pricePerKm: moneyFieldSchema,
  minimumDeliveryFee: moneyFieldSchema,
  updatedAt: isoDateTime.nullish(),
});

export const settingsBodySchema = settingsSchema.omit({ updatedAt: true });

export const mediaSchema = z.object({
  id: idSchema,
  url: z.string().min(1),
});

/** Admin category row: the public shape plus how many tools use it (blocks deletion). */
export const adminCategorySchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  description: z.string().nullable(),
  toolCount: z.number().int().min(0),
});

export const adminCategoryListSchema = z.array(adminCategorySchema);
