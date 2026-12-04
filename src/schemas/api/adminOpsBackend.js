import { z } from 'zod';
import { amountSchema, idSchema } from './common';
import { beBookingItemSchema, beBookingSchema } from './bookingBackend';

/**
 * Admin daily operations on the backend («Khan API — Full» §5, §7, §9, §10, 2026-12-03):
 * bookings, technician assignments, owner earnings and payments. The collection has no
 * example responses for these, so the schemas extend the customer booking (real samples
 * in docs/reports/samples/) and stay lenient until admin responses are read (P10).
 */

const text = z.string().nullish();
const when = z.string().nullish();
const money = amountSchema.nullish();

export const beUserRefSchema = z
  .object({
    id: idSchema.nullish(),
    phone: text,
    firstName: text,
    lastName: text,
    fullName: text,
    noShowCount: z.number().int().nullish(),
  })
  .passthrough();

/** One inspection photo and note, at handover or at return (C69). */
export const beInspectionSchema = z
  .object({
    id: idSchema.nullish(),
    bookingItemId: idSchema.nullish(),
    type: text,
    kind: text,
    stage: text,
    imageUrl: text,
    notes: text,
    damageLevel: text,
    createdAt: when,
  })
  .passthrough();

export const bePaymentSchema = z
  .object({
    id: idSchema,
    type: z.string().min(1),
    amount: amountSchema,
    createdAt: when,
    bookingId: idSchema.nullish(),
    booking: z.object({ id: idSchema.nullish(), code: text }).passthrough().nullish(),
    recipientUserId: idSchema.nullish(),
    recipientUser: beUserRefSchema.nullish(),
    recipient: beUserRefSchema.nullish(),
    createdByAdmin: beUserRefSchema.nullish(),
    admin: beUserRefSchema.nullish(),
    notes: text,
  })
  .passthrough();

/** The line's single Inspection row (live sample 2026-12-03: `inspection`, null before handover). */
export const beItemInspectionSchema = z
  .object({
    handoverImageUrl: text,
    handoverNotes: text,
    handoverAt: when,
    returnImageUrl: text,
    returnNotes: text,
    returnAt: when,
  })
  .passthrough();

const adminItemSchema = beBookingItemSchema.extend({
  toolUnit: z.object({ id: idSchema, code: z.string(), status: text }).passthrough().nullish(),
  inspection: beItemInspectionSchema.nullish(),
  inspections: z.array(beInspectionSchema).nullish(),
});

export const beAdminBookingSchema = beBookingSchema.extend({
  customer: beUserRefSchema.nullish(),
  user: beUserRefSchema.nullish(),
  bookingItems: z.array(adminItemSchema).nullish(),
  amountDueAtHandover: money,
  isOverdue: z.boolean().nullish(),
  noShowCount: z.number().int().nullish(),
  payments: z.array(bePaymentSchema).nullish(),
  inspections: z.array(beInspectionSchema).nullish(),
  technicianAssignment: z
    .object({ id: idSchema.nullish(), status: z.string(), technician: beUserRefSchema.nullish() })
    .passthrough()
    .nullish(),
});

/** A list as `[...]` or paged `{ items, total, totalPages }`. */
export function bePaged(item) {
  return z.union([
    z.array(item),
    z
      .object({
        items: z.array(item),
        total: z.number().int().min(0).nullish(),
        totalPages: z.number().int().min(0).nullish(),
      })
      .passthrough(),
  ]);
}

export const beAdminBookingListSchema = bePaged(beAdminBookingSchema);
export const bePaymentListSchema = bePaged(bePaymentSchema);

/** GET /payments/summary → { cashIn, cashOut, net, byType }. */
export const bePaymentSummarySchema = z
  .object({
    cashIn: money,
    cashOut: money,
    net: money,
    byType: z
      .union([
        z.record(z.string(), z.union([z.number(), z.object({}).passthrough()])),
        z.array(z.object({}).passthrough()),
      ])
      .nullish(),
  })
  .passthrough();

/** A technician's or an owner's unpaid balance (…/balances). */
export const beBalanceSchema = z
  .object({
    technicianId: idSchema.nullish(),
    ownerId: idSchema.nullish(),
    userId: idSchema.nullish(),
    technician: beUserRefSchema.nullish(),
    owner: beUserRefSchema.nullish(),
    user: beUserRefSchema.nullish(),
    pendingTotal: money,
    unpaidTotal: money,
    balance: money,
    amount: money,
    total: money,
    count: z.number().int().nullish(),
    pendingCount: z.number().int().nullish(),
  })
  .passthrough();

export const beBalanceListSchema = bePaged(beBalanceSchema);

/** GET /admin/tools/:id/safety-video-qr (C86). */
export const beSafetyQrSchema = z
  .object({ safetyVideoUrl: text, qrCodeBase64: z.string().min(1) })
  .passthrough();
