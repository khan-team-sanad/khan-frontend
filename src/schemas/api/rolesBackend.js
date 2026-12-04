import { z } from 'zod';
import { amountSchema, coordSchema, idSchema, rateSchema } from './common';

/**
 * Technician requests and owner earnings on the backend («Khan API — Full»,
 * FRONTEND_BREAKING_CHANGES §2, 2026-12-03). The collection has no example responses, so
 * these schemas follow the data model (requirements C1–C102 §3) and stay lenient: extra
 * fields pass, optional ones may be missing. Fixed as soon as real responses are read (P10).
 */

const text = z.string().nullish();
const when = z.string().nullish();
const money = amountSchema.nullish();

/** A list as `[...]`, or paged `{ items, total, totalPages }` like /bookings/my. */
export function beListOf(item) {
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

const toolRef = z.object({ id: idSchema.nullish(), name: z.string().nullish() }).passthrough();

const userRef = z
  .object({
    id: idSchema.nullish(),
    phone: text,
    firstName: text,
    lastName: text,
    fullName: text,
  })
  .passthrough();

export const beAssignmentBookingSchema = z
  .object({
    id: idSchema.nullish(),
    code: text,
    status: text,
    rentalType: text,
    duration: z.number().nullish(),
    startTime: when,
    endTime: when,
    confirmedAt: when,
    deliveryMethod: text,
    returnMethod: text,
    delivery: z
      .object({
        addressText: text,
        latitude: coordSchema.nullish(),
        longitude: coordSchema.nullish(),
      })
      .passthrough()
      .nullish(),
    customer: userRef.nullish(),
    bookingItems: z.array(z.object({ tool: toolRef.nullish() }).passthrough()).nullish(),
  })
  .passthrough();

/** One TechnicianAssignment (C1, C87): the request a technician sees or has accepted. */
export const beAssignmentSchema = z
  .object({
    id: idSchema,
    // Open-list responses may omit status (all are OPEN); visits always send it.
    status: z.string().min(1).nullish(),
    technicianFee: money,
    commissionRateAtBooking: rateSchema.nullish(),
    technicianShare: money,
    acceptedAt: when,
    completedAt: when,
    paidAt: when,
    createdAt: when,
    bookingId: idSchema.nullish(),
    booking: beAssignmentBookingSchema.nullish(),
    tools: z.array(toolRef).nullish(),
    technician: userRef.nullish(),
  })
  .passthrough();

/** One OwnerEarning (C59–C62). */
export const beOwnerEarningSchema = z
  .object({
    id: idSchema,
    amount: amountSchema,
    status: z.string().min(1),
    createdAt: when,
    paidAt: when,
    ownerId: idSchema.nullish(),
    owner: userRef.nullish(),
    booking: z.object({ id: idSchema.nullish(), code: text }).passthrough().nullish(),
    bookingItem: z
      .object({
        id: idSchema.nullish(),
        tool: toolRef.nullish(),
        toolUnit: z.object({ code: text }).passthrough().nullish(),
        booking: z.object({ id: idSchema.nullish(), code: text }).passthrough().nullish(),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();

/** One payout to the signed-in technician or owner (a Payment row, C21). Shape not yet seen live. */
export const bePayoutSchema = z
  .object({
    id: idSchema,
    amount: amountSchema,
    type: text,
    createdAt: when,
    paidAt: when,
    notes: text,
  })
  .passthrough();

/** Summaries come as a flat object of totals and counts; names are read leniently. */
export const beSummarySchema = z.record(z.string(), z.unknown());
