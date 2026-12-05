import { beBookingListSchema, beBookingSchema } from '@/schemas/api/bookingBackend';
import { mediaUrl } from '../media';
import { fromBackendRentalType } from './cart';
import { parseResponse } from './parse';

/**
 * The customer's bookings on the backend (khan-api Full, 2026-12-03; real samples in
 * docs/reports/samples/). Amounts pass through untouched (R3).
 * - There is no start time at booking: the rental clock starts at handover, so
 *   `startTime`/`endTime` stay null until then (PM decision, 2026-12-03).
 * - `rentalTotal` is the server's rent for the type and duration.
 * - OQ-05: CANCELLED + cancelReason NO_SHOW is shown as the NO_SHOW state.
 *
 * @typedef {{ id: any, toolId: any, toolName: string, imageUrl: string | null, packageId: any,
 *   unitCode: string | null, priceAtBooking: number, depositAmountAtBooking: number,
 *   protectionFeeAtBooking: number | null, lateFee: number | null, damageLevel: string | null,
 *   handoverAt: string | null, actualReturnTime: string | null, depositRefund: number | null }} BookingItem
 */

function normaliseStatus(status, cancelReason) {
  return status === 'CANCELLED' && cancelReason === 'NO_SHOW' ? 'NO_SHOW' : status;
}

const firstImage = (images) => {
  const img = (images ?? []).find((i) => i.isPrimary) ?? images?.[0];
  return img ? mediaUrl(img.imageUrl) : null;
};

/** @returns {BookingItem} */
function itemView(i) {
  return {
    id: i.id,
    toolId: i.tool.id,
    toolName: i.tool.name,
    imageUrl: firstImage(i.tool.images),
    packageId: i.packageId ?? null,
    unitCode: i.toolUnit?.code ?? null,
    priceAtBooking: i.priceAtBooking,
    depositAmountAtBooking: i.depositAmountAtBooking,
    protectionFeeAtBooking: i.protectionFeeAtBooking ?? null,
    lateFee: i.lateFee ?? null,
    damageLevel: i.damageLevel ?? null,
    handoverAt: i.handoverAt ?? null,
    actualReturnTime: i.actualReturnTime ?? null,
    depositRefund: i.depositRefund ?? null,
  };
}

/** The technician request as the customer sees it (OQ-25): who accepted, if sent. */
function requestView(a) {
  const t = a.technician ?? null;
  const name = t
    ? (t.fullName ?? ([t.firstName, t.lastName].filter(Boolean).join(' ') || null))
    : null;
  return {
    ...a,
    status: a.status,
    technicianName: a.technicianName ?? name,
    technicianPhone: a.technicianPhone ?? t?.phone ?? null,
    technicianFee: typeof a.technicianFee === 'number' ? a.technicianFee : null,
  };
}

export function bookingView(b) {
  const items = (b.bookingItems ?? []).map(itemView);
  const deadline = b.selfCancelDeadline ?? null;
  return {
    id: b.id,
    code: b.code,
    status: normaliseStatus(b.status, b.cancelReason),
    rentalType: fromBackendRentalType(b.rentalType),
    duration: b.duration,
    rentalTotal: b.rentalTotal ?? null,
    startTime: b.startTime ?? null,
    endTime: b.endTime ?? null,
    confirmedAt: b.confirmedAt ?? null,
    createdAt: b.createdAt ?? null,
    deliveryMethod: b.deliveryMethod ?? null,
    returnMethod: b.returnMethod ?? null,
    delivery: b.delivery
      ? {
          addressText: b.delivery.addressText ?? null,
          lat: b.delivery.latitude ?? null,
          lng: b.delivery.longitude ?? null,
          deliveryAmount: b.delivery.deliveryAmount ?? b.delivery.deliveryFee ?? null,
          collectionAmount: b.delivery.collectionAmount ?? b.delivery.collectionFee ?? null,
          driverName: b.delivery.driverName ?? null,
          driverPhone: b.delivery.driverPhone ?? null,
        }
      : null,
    items,
    itemCount: b._count?.bookingItems ?? items.length,
    packages: (b.bookingPackages ?? []).map((p) => ({
      id: p.packageId ?? p.package?.id ?? p.id,
      name: p.package?.name ?? p.name ?? '',
    })),
    technicianRequest: b.technicianAssignment ? requestView(b.technicianAssignment) : null,
    // Not in the customer detail yet (the admin detail has it): the page falls back to the
    // rent total when it is missing.
    amountDueAtHandover: b.amountDueAtHandover ?? null,
    // R12: the deadline is the server's; it nulls it once cancelling is no longer allowed.
    cancellableUntil: deadline,
    canCancel: b.status === 'CONFIRMED' && Boolean(deadline),
    cancelReason: b.cancelReason ?? null,
    cancelledAt: b.cancelledAt ?? null,
  };
}

export function mapBooking(data) {
  return bookingView(parseResponse(beBookingSchema, data, 'booking'));
}

/** GET /bookings/my → { items, total, totalPages }; page and size are the request's. */
export function mapBookingList(data, { page = 1, pageSize = 10 } = {}) {
  const list = parseResponse(beBookingListSchema, data, 'bookingList');
  return {
    items: list.items.map(bookingView),
    page,
    pageSize,
    total: list.total,
    pageCount: Math.max(1, list.totalPages),
  };
}
