import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import { bookingCode, buildQuote, settingValue, validateCheckout } from '../rules/booking';
import { authenticate, readJson } from './guard';
import { API, error, json, paged, withMockBehaviour } from './respond';
import { bookingSummaryView, customerBookingView, customerCanCancel } from './views';

/**
 * Quote, checkout and the customer's bookings (docs/api-contract.md §3.3;
 * C6, C9, C11, C14, C16, C20, C34, C39, C42, C46–C52, C68).
 */
const CUSTOMER_FEATURE_ROLES = ['CUSTOMER', 'OWNER', 'TECHNICIAN'];
const CURRENT = new Set(['CONFIRMED', 'ACTIVE']);

const fail = (e) => error(e.status, e.code, e.message, e.fields);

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

function ownBooking(request, params) {
  const auth = authenticate(request, CUSTOMER_FEATURE_ROLES);
  if (auth.response) return auth;
  const booking = db.findById('bookings', params.id);
  if (!booking) return { response: error(404, 'NOT_FOUND', 'لم نجد هذا الحجز.') };
  if (booking.customerId !== auth.user.id) {
    return { response: error(403, 'FORBIDDEN', 'هذا الحجز ليس لك.') };
  }
  return { user: auth.user, booking };
}

export const bookingHandlers = [
  http.post(
    `${API}/bookings/quote`,
    withMockBehaviour(async ({ request }) => {
      const input = await readJson(request);
      const invalid = validateCheckout(db, input, mockClock.nowMs());
      if (invalid) return fail(invalid);
      return json(buildQuote(db, input).quote);
    }),
  ),

  http.post(
    `${API}/bookings`,
    withMockBehaviour(async ({ request }) => {
      const auth = authenticate(request, CUSTOMER_FEATURE_ROLES);
      if (auth.response) return auth.response;
      const result = createBooking(auth.user, await readJson(request));
      if (result.error) return fail(result.error);
      return json(customerBookingView(db, result.booking), { status: 201 });
    }),
  ),

  http.get(
    `${API}/bookings`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, CUSTOMER_FEATURE_ROLES);
      if (auth.response) return auth.response;
      const url = new URL(request.url);
      const scope = url.searchParams.get('scope') === 'PAST' ? 'PAST' : 'CURRENT';
      const rows = db
        .filter('bookings', (b) => b.customerId === auth.user.id)
        .filter((b) => (scope === 'CURRENT' ? CURRENT.has(b.status) : !CURRENT.has(b.status)))
        .sort((a, b) =>
          scope === 'CURRENT'
            ? Date.parse(a.startTime) - Date.parse(b.startTime)
            : Date.parse(b.startTime) - Date.parse(a.startTime),
        )
        .map((b) => bookingSummaryView(db, b));
      return json(
        paged(rows, {
          page: url.searchParams.get('page'),
          pageSize: url.searchParams.get('pageSize'),
        }),
      );
    }),
  ),

  http.get(
    `${API}/bookings/:id`,
    withMockBehaviour(({ request, params }) => {
      const found = ownBooking(request, params);
      if (found.response) return found.response;
      return json(customerBookingView(db, found.booking));
    }),
  ),

  http.post(
    `${API}/bookings/:id/cancel`,
    withMockBehaviour(({ request, params }) => {
      const found = ownBooking(request, params);
      if (found.response) return found.response;
      const { booking, user } = found;
      if (booking.status !== 'CONFIRMED') {
        return error(422, 'INVALID_STATE', 'لا يمكن إلغاء هذا الحجز في حالته الحالية.');
      }
      if (!customerCanCancel(booking)) {
        return error(422, 'CANCEL_WINDOW_EXPIRED', 'انتهت مهلة الإلغاء. تواصل مع الإدارة.');
      }
      const updated = cancelBooking(booking, { reason: 'CUSTOMER_REQUEST', byUserId: user.id });
      return json(customerBookingView(db, updated));
    }),
  ),
];
