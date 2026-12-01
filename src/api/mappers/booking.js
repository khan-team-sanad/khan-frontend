import { bookingListSchema, bookingSchema, quoteSchema } from '@/schemas/api/booking';
import { parseResponse } from './parse';

/**
 * Quote and booking mappers (R2). Amounts are passed through untouched (R3).
 * OQ-05: CANCELLED + cancelReason NO_SHOW is shown as the NO_SHOW state.
 */

function normaliseStatus(status, cancelReason) {
  return status === 'CANCELLED' && cancelReason === 'NO_SHOW' ? 'NO_SHOW' : status;
}

/** @returns {import('zod').infer<typeof quoteSchema>} */
export function mapQuote(data) {
  const q = parseResponse(quoteSchema, data, 'quote');
  return {
    ...q,
    items: q.items.map((i) => ({
      ...i,
      fromPackageId: i.fromPackageId ?? null,
      splitFromPackage: Boolean(i.splitFromPackage),
    })),
    delivery: q.delivery ?? null,
    technicianFee: q.technicianFee ?? null,
    unavailableCount: q.items.filter((i) => !i.available).length,
  };
}

export function mapBooking(data) {
  const b = parseResponse(bookingSchema, data, 'booking');
  return {
    ...b,
    status: normaliseStatus(b.status, b.cancelReason),
    delivery: b.delivery ?? null,
    technicianRequest: b.technicianRequest ?? null,
    cancellableUntil: b.cancellableUntil ?? null,
    cancelReason: b.cancelReason ?? null,
    cancelledAt: b.cancelledAt ?? null,
    items: b.items.map((i) => ({
      ...i,
      fromPackageId: i.fromPackageId ?? null,
      handoverAt: i.handoverAt ?? null,
      actualReturnTime: i.actualReturnTime ?? null,
      damageLevel: i.damageLevel ?? null,
      lateFee: i.lateFee ?? null,
      depositRefund: i.depositRefund ?? null,
    })),
  };
}

export function mapBookingList(data) {
  const list = parseResponse(bookingListSchema, data, 'bookingList');
  const itemCount = list.total;
  return {
    items: list.items,
    page: list.page,
    pageSize: list.pageSize,
    total: list.total,
    pageCount: Math.max(1, Math.ceil(itemCount / list.pageSize)),
  };
}
