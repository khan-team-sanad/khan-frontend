import { db } from '../db';
import { mockClock } from '../devState';
import { bookingCode, buildQuote, settingValue, validateCheckout } from '../rules/booking';

/**
 * Booking helpers of the mock server (C9, C11, C14, C16, C20, C42). The customer's routes
 * follow the backend contract in cart.js; createBooking (dated, the old checkout input) and
 * cancelBooking stay as setup for the admin operations and the tests.
 */

/** Creates the booking atomically (C9): availability is re-checked inside the transaction. */
export function createBooking(customer, input) {
  return db.transaction(() => {
    const nowMs = mockClock.nowMs();
    const invalid = validateCheckout(db, input, nowMs);
    if (invalid) return { error: invalid };

    const built = buildQuote(db, input);
    const missing = built.lines.filter((l) => !l.available);
    if (missing.length) {
      return {
        error: {
          status: 409,
          code: 'ITEM_UNAVAILABLE',
          message: `${missing.map((l) => l.name).join('، ')} لم يعد متاحاً في هذا الموعد.`,
          fields: Object.fromEntries(
            built.lines
              .map((l, i) => [l, i])
              .filter(([l]) => !l.available)
              .map(([, i]) => [`items.${i}`, 'غير متاح']),
          ),
        },
      };
    }

    const id = db.nextId('bookings');
    const booking = db.insert('bookings', {
      id,
      code: bookingCode(id),
      customerId: customer.id,
      status: 'CONFIRMED', // C20
      rentalType: input.rentalType,
      startTime: new Date(built.startMs).toISOString(),
      endTime: new Date(built.endMs).toISOString(),
      deliveryMethod: input.deliveryMethod,
      returnMethod: input.returnMethod,
      cancelledAt: null,
      cancelReason: null,
      cancelledByUserId: null,
      createdAt: mockClock.iso(),
    });

    built.lines.forEach((l) =>
      db.insert('bookingItems', {
        bookingId: id,
        toolId: l.refId,
        toolUnitId: l.unitId, // OQ-01: allocated by the server at booking time
        packageId: l.fromPackageId && !l.splitFromPackage ? l.fromPackageId : null,
        hourlyPriceAtBooking: l.tool.hourlyPrice,
        dailyPriceAtBooking: l.tool.dailyPrice,
        priceAtBooking: l.rent,
        depositAmountAtBooking: l.deposit,
        protectionFeeAtBooking: l.protectionFee,
        damageLevel: null,
        actualReturnTime: null,
      }),
    );
    built.packages
      .filter((p) => !p.split)
      .forEach((p) =>
        db.insert('bookingPackages', {
          bookingId: id,
          packageId: p.id,
          packagePriceAtBooking: p.price,
        }),
      );
    if (built.delivery) {
      db.insert('bookingDeliveries', {
        bookingId: id,
        addressText: input.location.addressText.trim(),
        latitude: input.location.lat,
        longitude: input.location.lng,
        deliveryAmount: built.delivery.deliveryAmount,
        collectionAmount: built.delivery.collectionAmount,
        driverName: null,
        driverPhone: null,
      });
    }
    if (input.technicianRequested) {
      // C16: the request opens with the booking; commission is a snapshot (C64).
      db.insert('technicianAssignments', {
        bookingId: id,
        technicianId: null,
        technicianFee: built.technicianFee,
        commissionRateAtBooking: settingValue(db, 'TECHNICIAN_COMMISSION_PERCENT'),
        status: 'OPEN',
        acceptedAt: null,
        completedAt: null,
        createdAt: mockClock.iso(),
      });
    }
    return { booking };
  });
}

/** Cancels a booking and its technician request in one step (C42). */
export function cancelBooking(booking, { reason, byUserId }) {
  return db.transaction(() => {
    const updated = db.update('bookings', booking.id, {
      status: 'CANCELLED',
      cancelReason: reason,
      cancelledAt: mockClock.iso(),
      cancelledByUserId: byUserId,
    });
    const t = db.find('technicianAssignments', (a) => a.bookingId === booking.id);
    if (t && (t.status === 'OPEN' || t.status === 'ACCEPTED')) {
      db.update('technicianAssignments', t.id, { status: 'CANCELLED' });
    }
    return updated;
  });
}

/**
 * The customer routes moved to cart.js (the backend contract, khan-api Full). This file keeps
 * createBooking and cancelBooking, used by the admin operations and the tests as setup.
 */
export const bookingHandlers = [];
