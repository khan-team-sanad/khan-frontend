import { mockClock } from '../devState';
import { MOCK_ENV } from '../mockEnv';
import {
  bookingTotals,
  depositRefundFor,
  lateFeeFor,
  technicianRequestStatus,
} from '../rules/booking';

/**
 * Response shapes built from the ERD-shaped tables (docs/api-contract.md §3.3).
 * Shared by the customer and admin handlers.
 */

const iso = (ms) => new Date(ms).toISOString();

export function cancellableUntil(booking) {
  return iso(Date.parse(booking.createdAt) + MOCK_ENV.customerCancelWindowMinutes * 60_000);
}

/** C39: CONFIRMED and within the window from submission; the server is the judge. */
export function customerCanCancel(booking, nowMs = mockClock.nowMs()) {
  return booking.status === 'CONFIRMED' && nowMs < Date.parse(cancellableUntil(booking));
}

/** One booking line with its handover/return results (P5.2). */
export function bookingItemView(db, booking, item, { withUnit = false } = {}) {
  const tool = db.findById('tools', item.toolId);
  const inspection = db.find('inspections', (i) => i.bookingItemId === item.id);
  const unit = item.toolUnitId ? db.findById('toolUnits', item.toolUnitId) : null;
  const returned = Boolean(item.actualReturnTime);
  return {
    id: item.id,
    toolId: item.toolId,
    toolName: tool?.name ?? '—',
    ...(withUnit ? { unitCode: unit?.code ?? null, unitId: unit?.id ?? null } : {}),
    fromPackageId: item.packageId ?? null,
    priceAtBooking: item.priceAtBooking,
    depositAmountAtBooking: item.depositAmountAtBooking,
    protectionFeeAtBooking: item.protectionFeeAtBooking,
    handoverAt: inspection?.handoverAt ?? null,
    actualReturnTime: item.actualReturnTime ?? null,
    damageLevel: item.damageLevel ?? null,
    lateFee: returned
      ? lateFeeFor(
          Date.parse(booking.endTime),
          Date.parse(item.actualReturnTime),
          item.dailyPriceAtBooking,
        )
      : null,
    depositRefund: returned
      ? depositRefundFor(item.damageLevel, item.protectionFeeAtBooking, item.depositAmountAtBooking)
      : null,
  };
}

function technicianRequestView(db, booking, { computed }) {
  const t = db.find('technicianAssignments', (a) => a.bookingId === booking.id);
  if (!t) return null;
  const tech = t.technicianId ? db.findById('users', t.technicianId) : null;
  const status = computed ? technicianRequestStatus(t, booking, mockClock.nowMs()) : t.status;
  const showTech = tech && (t.status === 'ACCEPTED' || t.status === 'COMPLETED');
  return {
    id: t.id,
    status,
    technicianName: showTech ? tech.fullName : null,
    technicianPhone: showTech ? tech.phone : null,
  };
}

function deliveryView(db, booking) {
  const d = db.find('bookingDeliveries', (x) => x.bookingId === booking.id);
  if (!d) return null;
  return {
    addressText: d.addressText,
    lat: d.latitude,
    lng: d.longitude,
    deliveryAmount: d.deliveryAmount,
    collectionAmount: d.collectionAmount,
    driverName: d.driverName ?? null,
    driverPhone: d.driverPhone ?? null,
  };
}

/** Booking as its customer sees it (no unit codes, OQ-01). */
export function customerBookingView(db, booking) {
  const items = db.filter('bookingItems', (bi) => bi.bookingId === booking.id);
  const { totals, payableAtHandover } = bookingTotals(db, booking);
  return {
    id: booking.id,
    code: booking.code,
    status: booking.status,
    rentalType: booking.rentalType,
    startTime: booking.startTime,
    endTime: booking.endTime,
    deliveryMethod: booking.deliveryMethod,
    returnMethod: booking.returnMethod,
    delivery: deliveryView(db, booking),
    items: items.map((item) => bookingItemView(db, booking, item)),
    packages: db
      .filter('bookingPackages', (bp) => bp.bookingId === booking.id)
      .map((bp) => ({
        id: bp.packageId,
        name: db.findById('packages', bp.packageId)?.name ?? '—',
        price: bp.packagePriceAtBooking,
      })),
    technicianRequest: technicianRequestView(db, booking, { computed: false }),
    totals,
    payableAtHandover,
    cancellableUntil: cancellableUntil(booking),
    canCancel: customerCanCancel(booking),
    cancelReason: booking.cancelReason ?? null,
    cancelledAt: booking.cancelledAt ?? null,
    createdAt: booking.createdAt,
  };
}

export function bookingSummaryView(db, booking) {
  return {
    id: booking.id,
    code: booking.code,
    status: booking.status,
    rentalType: booking.rentalType,
    startTime: booking.startTime,
    endTime: booking.endTime,
    itemCount: db.filter('bookingItems', (bi) => bi.bookingId === booking.id).length,
    payableAtHandover: bookingTotals(db, booking).payableAtHandover,
  };
}

/** Exposed for admin views (P6). */
export const internals = { deliveryView, technicianRequestView };
