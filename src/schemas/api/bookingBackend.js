import { z } from 'zod';
import { amountSchema, idSchema } from './common';

/**
 * The customer's cart and bookings on the backend («Khan API — Full» collection and
 * FRONTEND_BREAKING_CHANGES, 2026-12-03). Built from real responses of the test server,
 * kept in docs/reports/samples/. The `{ success, data }` envelope is removed by the client.
 * Lenient where the document and the live server differ (the live server is a release
 * behind): both summary shapes are accepted, and extras pass through.
 */

const text = z.string().nullish();
const when = z.string().nullish();
const money = amountSchema;

export const beImageRefSchema = z
  .object({ id: idSchema, imageUrl: z.string().min(1), isPrimary: z.boolean().optional() })
  .passthrough();

export const beToolRefSchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    images: z.array(beImageRefSchema).nullish(),
    technicianFee: money.nullish(),
  })
  .passthrough();

export const beCartLineSchema = z
  .object({
    id: idSchema,
    packageId: idSchema.nullish(),
    hourlyPriceAtBooking: money,
    dailyPriceAtBooking: money,
    depositAmountAtBooking: money,
    tool: beToolRefSchema,
  })
  .passthrough();

export const beCartPackageSchema = z
  .object({
    id: idSchema.nullish(),
    packageId: idSchema.nullish(),
    name: text,
    package: z.object({ id: idSchema, name: z.string() }).passthrough().nullish(),
    hourlyPriceAtBooking: money.nullish(),
    dailyPriceAtBooking: money.nullish(),
  })
  .passthrough();

export const beDeliverySchema = z
  .object({
    addressText: text,
    latitude: z.number().nullish(),
    longitude: z.number().nullish(),
    deliveryFee: money.nullish(),
    collectionFee: money.nullish(),
    distanceKm: z.number().nullish(),
    driverName: text,
    driverPhone: text,
  })
  .passthrough();

/** The live server sends technicianFee/technicianAvailable; the document a `technician` object. */
export const beCartSummarySchema = z
  .object({
    perHour: money,
    perDay: money,
    depositTotal: money,
    deliveryTotal: money,
    protectionPercent: z.number().nullish(),
    technicianFee: money.nullish(),
    technicianAvailable: z.boolean().nullish(),
    technician: z
      .object({
        fee: money.nullish(),
        available: z.boolean().nullish(),
        unsupportedTools: z.array(z.any()).nullish(),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();

export const beCartSchema = z
  .object({
    id: idSchema,
    expiresAt: when,
    hold: z.object({ expiresAt: when, message: text }).passthrough().nullish(),
    deliveryMethod: z.string().nullish(),
    returnMethod: z.string().nullish(),
    delivery: beDeliverySchema.nullish(),
    bookingPackages: z.array(beCartPackageSchema).nullish(),
    bookingItems: z.array(beCartLineSchema),
    summary: beCartSummarySchema,
  })
  .passthrough();

/** POST /bookings/cart/items → { notice, cart }. `notice` explains a split package. */
export const beAddToCartSchema = z
  .object({
    notice: z.union([z.string(), z.object({}).passthrough()]).nullish(),
    cart: beCartSchema,
  })
  .passthrough();

export const beBookingItemSchema = z
  .object({
    id: idSchema,
    packageId: idSchema.nullish(),
    priceAtBooking: money,
    depositAmountAtBooking: money,
    protectionFeeAtBooking: money.nullish(),
    lateFee: money.nullish(),
    damageLevel: text,
    actualReturnTime: when,
    handoverAt: when,
    depositRefund: money.nullish(),
    tool: beToolRefSchema,
    toolUnit: z.object({ id: idSchema, code: z.string() }).passthrough().nullish(),
  })
  .passthrough();

export const beBookingSchema = z
  .object({
    id: idSchema,
    code: z.string().min(1),
    status: z.string().min(1),
    rentalType: z.string().min(1),
    duration: z.number().int().min(1),
    rentalTotal: money.nullish(),
    startTime: when,
    endTime: when,
    confirmedAt: when,
    createdAt: when,
    _count: z.object({ bookingItems: z.number().int() }).partial().nullish(),
    deliveryMethod: z.string().nullish(),
    returnMethod: z.string().nullish(),
    cancelReason: text,
    cancelledAt: when,
    delivery: beDeliverySchema.nullish(),
    bookingPackages: z.array(beCartPackageSchema).nullish(),
    bookingItems: z.array(beBookingItemSchema).nullish(),
    technicianAssignment: z.object({ status: z.string() }).passthrough().nullish(),
    selfCancelDeadline: when,
  })
  .passthrough();

export const beBookingListSchema = z
  .object({
    items: z.array(beBookingSchema),
    total: z.number().int().min(0),
    totalPages: z.number().int().min(0),
  })
  .passthrough();

/** Body of a 409 on confirm: the cart changed (1.5). */
export const beCartConflictSchema = z
  .object({
    message: z.union([z.string(), z.array(z.string())]).nullish(),
    removedTools: z
      .array(
        z
          .object({ toolId: idSchema, name: z.string(), unavailableCount: z.number().nullish() })
          .passthrough(),
      )
      .nullish(),
    splitPackages: z
      .array(z.object({ packageId: idSchema, name: z.string() }).passthrough())
      .nullish(),
    cart: beCartSchema.nullish(),
  })
  .passthrough();

// ── Request bodies ──────────────────────────────────────────────────────────────────────
export const beAddToolBodySchema = z.object({
  toolId: idSchema,
  quantity: z.number().int().min(1),
});
export const beAddPackageBodySchema = z.object({ packageId: idSchema });
export const beCartDeliveryBodySchema = z.object({
  deliveryMethod: z.enum(['PICKUP', 'DELIVERY']),
  returnMethod: z.enum(['SELF', 'COLLECTION']),
  addressText: z.string().min(1).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});
export const beConfirmBodySchema = z.object({
  rentalType: z.enum(['HOURLY', 'DAILY']),
  duration: z.number().int().min(1),
  withProtection: z.boolean(),
  withTechnician: z.boolean(),
});
