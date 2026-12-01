import { z } from 'zod';
import { BOOKING_STATUS, BOOKING_SCOPE } from '@/constants/bookingStatus';
import { CANCEL_REASON } from '@/constants/cancelReason';
import { DAMAGE_LEVEL } from '@/constants/damageLevel';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { TECHNICIAN_REQUEST_STATUS } from '@/constants/technicianRequestStatus';
import {
  amountSchema,
  cashAmountSchema,
  enumOf,
  idSchema,
  isoDateTime,
  locationSchema,
  pagedSchema,
  phoneSchema,
} from './common';

/** Quote, checkout and bookings (C6, C9, C11, C14, C20, C34, C39, C46–C52). */

export const ITEM_KIND = Object.freeze({ TOOL: 'TOOL', PACKAGE: 'PACKAGE' });
const itemKindSchema = z.enum([ITEM_KIND.TOOL, ITEM_KIND.PACKAGE]);

/** Request body for POST /bookings/quote and POST /bookings. */
export const checkoutInputSchema = z
  .object({
    items: z.array(z.object({ kind: itemKindSchema, id: idSchema })).min(1),
    rentalType: enumOf(RENTAL_TYPE),
    startTime: isoDateTime,
    duration: z.number().int().min(1),
    deliveryMethod: enumOf(DELIVERY_METHOD),
    returnMethod: enumOf(RETURN_METHOD),
    location: locationSchema.optional(),
    protectionSelected: z.boolean(),
    technicianRequested: z.boolean(),
  })
  .refine(
    (v) =>
      !(v.deliveryMethod === 'DELIVERY' || v.returnMethod === 'COLLECTION') || Boolean(v.location),
    { error: 'location is required with DELIVERY or COLLECTION (C51)', path: ['location'] },
  );

const totalsSchema = z.object({
  rent: amountSchema,
  deposits: amountSchema,
  protection: amountSchema,
  delivery: amountSchema,
  technician: amountSchema,
  grandTotal: amountSchema,
});

export const quoteItemSchema = z.object({
  kind: itemKindSchema,
  refId: idSchema,
  name: z.string().min(1),
  available: z.boolean(),
  fromPackageId: idSchema.nullish(),
  splitFromPackage: z.boolean().optional(),
  rent: amountSchema,
  deposit: amountSchema,
  protectionFee: amountSchema,
});

export const quotePackageSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  price: amountSchema,
  split: z.boolean(),
});

export const quoteSchema = z.object({
  startTime: isoDateTime,
  endTime: isoDateTime,
  items: z.array(quoteItemSchema),
  packages: z.array(quotePackageSchema),
  delivery: z
    .object({
      distanceKm: z.number().nonnegative(),
      deliveryAmount: amountSchema,
      collectionAmount: amountSchema,
    })
    .nullish(),
  technicianFee: amountSchema.nullish(),
  totals: totalsSchema,
  payableAtHandover: cashAmountSchema,
});

export const bookingItemSchema = z.object({
  id: idSchema,
  toolId: idSchema,
  toolName: z.string().min(1),
  unitCode: z.string().nullish(),
  fromPackageId: idSchema.nullish(),
  priceAtBooking: amountSchema,
  depositAmountAtBooking: amountSchema,
  protectionFeeAtBooking: amountSchema,
  handoverAt: isoDateTime.nullish(),
  actualReturnTime: isoDateTime.nullish(),
  damageLevel: enumOf(DAMAGE_LEVEL).nullish(),
  lateFee: amountSchema.nullish(),
  depositRefund: amountSchema.nullish(),
});

export const bookingDeliverySchema = z.object({
  addressText: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
  deliveryAmount: amountSchema,
  collectionAmount: amountSchema,
  driverName: z.string().nullish(),
  driverPhone: z.string().nullish(),
});

export const bookingTechnicianRequestSchema = z.object({
  id: idSchema.optional(),
  status: enumOf(TECHNICIAN_REQUEST_STATUS),
  technicianName: z.string().nullish(),
  technicianPhone: phoneSchema.nullish(),
});

/**
 * Booking as the customer sees it. `status` also accepts CANCELLED + cancelReason NO_SHOW,
 * which the mapper normalises to NO_SHOW (OQ-05).
 */
export const bookingSchema = z.object({
  id: idSchema,
  code: z.string().min(1),
  status: enumOf(BOOKING_STATUS),
  rentalType: enumOf(RENTAL_TYPE),
  startTime: isoDateTime,
  endTime: isoDateTime,
  deliveryMethod: enumOf(DELIVERY_METHOD),
  returnMethod: enumOf(RETURN_METHOD),
  delivery: bookingDeliverySchema.nullish(),
  items: z.array(bookingItemSchema).min(1),
  packages: z.array(z.object({ id: idSchema, name: z.string().min(1), price: amountSchema })),
  technicianRequest: bookingTechnicianRequestSchema.nullish(),
  totals: totalsSchema,
  payableAtHandover: cashAmountSchema,
  cancellableUntil: isoDateTime.nullish(),
  canCancel: z.boolean(),
  cancelReason: enumOf(CANCEL_REASON).nullish(),
  cancelledAt: isoDateTime.nullish(),
  createdAt: isoDateTime,
});

export const bookingSummarySchema = z.object({
  id: idSchema,
  code: z.string().min(1),
  status: enumOf(BOOKING_STATUS),
  rentalType: enumOf(RENTAL_TYPE),
  startTime: isoDateTime,
  endTime: isoDateTime,
  itemCount: z.number().int().min(1),
  payableAtHandover: cashAmountSchema,
});

export const bookingListSchema = pagedSchema(bookingSummarySchema);

export const bookingListQuerySchema = z.object({
  scope: z.enum([BOOKING_SCOPE.CURRENT, BOOKING_SCOPE.PAST]),
  page: z.number().int().min(1).optional(),
});
