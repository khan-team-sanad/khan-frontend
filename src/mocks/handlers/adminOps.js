import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import { HOUR_MS, bookingTotals, depositRefundFor, lateFeeFor } from '../rules/booking';
import { roundTo5 } from '../rules/money';
import { fileUrl, readForm } from './adminCatalog';
import { cancelBooking } from './bookings';
import { customerBookingViewBe } from './cart';
import { authenticate, readJson } from './guard';
import { API, json, withMockBehaviour } from './respond';
import { assignmentView as technicianAssignmentView, earningView, technicianShare } from './roles';

/**
 * Admin daily operations on the BACKEND's contract («Khan API — Full» §5, §7, §9, §10,
 * 2026-12-03), for the automated tests only (the app runs on the real backend). Successes
 * are wrapped { success, data }; errors use the NestJS shape { message, error, statusCode }.
 * Lists are { items, total, totalPages }. Money is computed here only because this is the
 * mock (R3).
 */
const ok = (data, status = 200) => json({ success: true, data }, { status });
const ERROR_NAMES = { 400: 'Bad Request', 404: 'Not Found', 409: 'Conflict' };
const nest = (status, message) =>
  json({ message, error: ERROR_NAMES[status] ?? 'Error', statusCode: status }, { status });
const notFound = (what) => nest(404, `لم نجد ${what}.`);

const DAY_MS = 24 * HOUR_MS;
const PHONE = /^09\d{8}$/;
const nowMs = () => mockClock.nowMs();
const iso = (ms) => new Date(ms).toISOString();

const itemsOf = (bookingId) => db.filter('bookingItems', (bi) => bi.bookingId === bookingId);
const isOverdue = (b) => b.status === 'ACTIVE' && b.endTime && Date.parse(b.endTime) < nowMs();
const lineClosed = (i) => Boolean(i.actualReturnTime || i.lostAt);

const person = (u) =>
  u
    ? {
        id: u.id,
        phone: u.phone,
        fullName: u.fullName ?? null,
        noShowCount: u.noShowCount ?? 0,
      }
    : null;

function paymentBe(p) {
  const booking = p.bookingId ? db.findById('bookings', p.bookingId) : null;
  return {
    id: p.id,
    type: p.type,
    amount: p.amount,
    createdAt: p.createdAt,
    bookingId: p.bookingId,
    booking: booking ? { id: booking.id, code: booking.code } : null,
    recipientUserId: p.recipientUserId,
    recipientUser: person(p.recipientUserId ? db.findById('users', p.recipientUserId) : null),
    createdByAdmin: person(db.findById('users', p.createdByAdminId)),
  };
}

function inspectionsOf(item) {
  const i = db.find('inspections', (x) => x.bookingItemId === item.id);
  if (!i) return [];
  return [
    i.handoverImageUrl || i.handoverAt
      ? {
          bookingItemId: item.id,
          type: 'HANDOVER',
          imageUrl: i.handoverImageUrl,
          notes: i.handoverNotes,
        }
      : null,
    i.returnImageUrl || i.returnAt
      ? { bookingItemId: item.id, type: 'RETURN', imageUrl: i.returnImageUrl, notes: i.returnNotes }
      : null,
  ].filter(Boolean);
}

/** GET /admin/bookings/:id: the customer booking plus customer, units, inspections, cash. */
export function adminBookingBe(b) {
  const base = customerBookingViewBe(b);
  const customer = db.findById('users', b.customerId);
  const assignment = db.find('technicianAssignments', (a) => a.bookingId === b.id);
  const stored = itemsOf(b.id);
  // Before handover there is no start time (OQ-47): the clock starts at handover (C93).
  const started = b.status !== 'CONFIRMED';
  return {
    ...base,
    startTime: started ? (b.startTime ?? null) : null,
    endTime: started ? (b.endTime ?? null) : null,
    customer: person(customer),
    noShowCount: customer?.noShowCount ?? 0,
    isOverdue: Boolean(isOverdue(b)),
    amountDueAtHandover: b.status === 'CONFIRMED' ? bookingTotals(db, b).payableAtHandover : 0,
    bookingItems: base.bookingItems.map((line) => {
      const item = stored.find((i) => i.id === line.id);
      const unit = item.toolUnitId ? db.findById('toolUnits', item.toolUnitId) : null;
      return {
        ...line,
        toolUnit: unit ? { id: unit.id, code: unit.code, status: unit.status } : null,
        inspections: inspectionsOf(item),
      };
    }),
    payments: db.filter('payments', (p) => p.bookingId === b.id).map(paymentBe),
    technicianAssignment: assignment
      ? {
          id: assignment.id,
          status: assignment.status,
          technician: person(
            assignment.technicianId ? db.findById('users', assignment.technicianId) : null,
          ),
        }
      : null,
  };
}

function pageOf(rows, url) {
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const limit = Math.max(1, Number(url.searchParams.get('limit')) || 10);
  return {
    items: rows.slice((page - 1) * limit, page * limit),
    total: rows.length,
    totalPages: Math.ceil(rows.length / limit),
  };
}

const dayBounds = (url) => {
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  return {
    fromMs: from ? Date.parse(`${from}T00:00:00+03:00`) : null,
    // Like the backend: a date-only `to` is that day's first instant; a full time is exact.
    toMs: to ? Date.parse(to.includes('T') ? to : `${to}T00:00:00+03:00`) : null,
  };
};
const inRange = ({ fromMs, toMs }, at) =>
  (fromMs === null || Date.parse(at) >= fromMs) && (toMs === null || Date.parse(at) < toMs);

function recordPayment({ bookingId = null, type, amount, adminId, recipientUserId = null }) {
  if (!amount) return null;
  return db.insert('payments', {
    bookingId,
    recipientUserId,
    type,
    amount,
    createdByAdminId: adminId,
    createdAt: mockClock.iso(),
  });
}

/** Payments collected at handover (C3, C21), each rounded to 5 (C33). */
function handoverPayments(booking) {
  const { totals } = bookingTotals(db, booking);
  const delivery = db.find('bookingDeliveries', (d) => d.bookingId === booking.id);
  return [
    { type: 'RENT', amount: roundTo5(totals.rent) },
    { type: 'DEPOSIT', amount: roundTo5(totals.deposits) },
    { type: 'PROTECTION_FEE', amount: roundTo5(totals.protection) },
    { type: 'DELIVERY_FEE', amount: roundTo5(delivery?.deliveryAmount ?? 0) },
    { type: 'COLLECTION_FEE', amount: roundTo5(delivery?.collectionAmount ?? 0) },
    { type: 'TECHNICIAN_FEE', amount: roundTo5(totals.technician) },
  ].filter((p) => p.amount > 0);
}

/** The booked length in ms: duration × hour or day (seeded bookings carry start and end). */
function bookedLengthMs(b) {
  const unit = b.rentalType === 'HOUR' ? HOUR_MS : DAY_MS;
  if (b.duration) return b.duration * unit;
  if (b.startTime && b.endTime) {
    return Math.max(1, Math.round((Date.parse(b.endTime) - Date.parse(b.startTime)) / unit)) * unit;
  }
  return unit;
}

/** Closes the booking once every line is returned or lost (C72). */
function closeIfDone(booking) {
  if (itemsOf(booking.id).every(lineClosed)) {
    return db.update('bookings', booking.id, { status: 'RETURNED' });
  }
  return db.findById('bookings', booking.id);
}

function assignmentBe(t) {
  const tech = t.technicianId ? db.findById('users', t.technicianId) : null;
  return {
    ...technicianAssignmentView(t),
    technicianShare: technicianShare(t),
    technician: person(tech),
  };
}

const route = (method, path, resolver) =>
  http[method](
    `${API}${path}`,
    withMockBehaviour(async (info) => {
      const auth = authenticate(info.request, ['ADMIN']);
      if (auth.response) return auth.response;
      return resolver({ ...info, admin: auth.user, url: new URL(info.request.url) });
    }),
  );

const withBooking = (resolver) => (info) => {
  const booking = db.findById('bookings', info.params.id);
  return booking ? resolver({ ...info, booking }) : notFound('هذا الحجز');
};

const withLine = (resolver) =>
  withBooking((info) => {
    const item = itemsOf(info.booking.id).find((i) => String(i.id) === String(info.params.itemId));
    return item ? resolver({ ...info, item }) : notFound('هذا السطر');
  });

// 1×1 transparent PNG: enough for an <img> in tests.
const QR_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

export const adminOpsHandlers = [
  // ── Bookings (§5) ──────────────────────────────────────────────────────────────────────
  route('get', '/admin/bookings', ({ url }) => {
    const q = (k) => url.searchParams.get(k);
    const search = q('search')?.trim().toUpperCase();
    const ending = Number(q('endingWithinMinutes')) || null;
    const range = dayBounds(url);
    const rows = db
      .filter('bookings', (b) => !q('status') || b.status === q('status'))
      .filter((b) => !q('deliveryMethod') || b.deliveryMethod === q('deliveryMethod'))
      .filter((b) => q('overdue') !== 'true' || isOverdue(b))
      .filter(
        (b) =>
          !ending ||
          (b.status === 'ACTIVE' &&
            b.endTime &&
            Date.parse(b.endTime) >= nowMs() &&
            Date.parse(b.endTime) - nowMs() <= ending * 60_000),
      )
      .filter((b) => {
        if (!search) return true;
        const phone = db.findById('users', b.customerId)?.phone ?? '';
        return b.code.toUpperCase().includes(search) || phone.includes(search);
      })
      .filter((b) => inRange(range, b.confirmedAt ?? b.createdAt))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
      .map(adminBookingBe);
    return ok(pageOf(rows, url));
  }),

  route(
    'get',
    '/admin/bookings/:id',
    withBooking(({ booking }) => ok(adminBookingBe(booking))),
  ),

  route(
    'patch',
    '/admin/bookings/:id/driver',
    withBooking(async ({ request, booking }) => {
      const delivery = db.find('bookingDeliveries', (d) => d.bookingId === booking.id);
      if (!delivery || !['CONFIRMED', 'ACTIVE'].includes(booking.status)) {
        return nest(400, 'بيانات السائق للحجوزات المؤكدة أو الجارية مع توصيل أو استلام فقط.');
      }
      const { driverName, driverPhone } = await readJson(request);
      if (!String(driverName ?? '').trim()) return nest(400, 'اكتب اسم السائق.');
      if (!PHONE.test(String(driverPhone ?? ''))) {
        return nest(400, 'رقم السائق: رقم سوري يبدأ بـ 09 من 10 أرقام.');
      }
      db.update('bookingDeliveries', delivery.id, { driverName: driverName.trim(), driverPhone });
      return ok(adminBookingBe(booking));
    }),
  ),

  route(
    'patch',
    '/admin/bookings/:id/items/:itemId/unit',
    withLine(async ({ request, booking, item }) => {
      if (booking.status !== 'CONFIRMED') return nest(400, 'تبديل القطعة قبل التسليم فقط.');
      const { toolUnitId } = await readJson(request);
      const unit = db.findById('toolUnits', toolUnitId);
      if (!unit || unit.toolId !== item.toolId || unit.status !== 'AVAILABLE') {
        return nest(400, 'القطعة غير متاحة.');
      }
      db.update('bookingItems', item.id, { toolUnitId: unit.id });
      return ok(adminBookingBe(booking));
    }),
  ),

  // Handover (C5, C62, C69, C93, C101): multipart, `items` JSON and one image per line.
  route(
    'post',
    '/admin/bookings/:id/handover',
    withBooking(async ({ request, booking, admin }) => {
      if (booking.status !== 'CONFIRMED') return nest(400, 'التسليم لحجز مؤكَّد فقط.');
      const { fields, files } = await readForm(request);
      let lines;
      try {
        lines = JSON.parse(fields.items ?? '[]');
      } catch {
        return nest(400, 'items: JSON غير صالح.');
      }
      const stored = itemsOf(booking.id);
      const images = files.images ?? [];
      if (!Array.isArray(lines) || lines.length !== stored.length) {
        return nest(400, 'أدخل بيانات التسليم لكل أدوات الحجز.');
      }
      if (images.length !== lines.length) return nest(400, 'صورة التسليم مطلوبة لكل أداة.');
      for (const line of lines) {
        const item = stored.find((i) => String(i.id) === String(line.bookingItemId));
        if (!item) return nest(400, 'سطر غير معروف.');
        if (line.toolUnitId) {
          const unit = db.findById('toolUnits', line.toolUnitId);
          if (!unit || unit.toolId !== item.toolId || unit.status !== 'AVAILABLE') {
            return nest(400, 'القطعة غير متاحة.');
          }
        }
      }
      const updated = db.transaction(() => {
        const at = nowMs();
        lines.forEach((line, idx) => {
          const item = stored.find((i) => String(i.id) === String(line.bookingItemId));
          const unitId = line.toolUnitId ? Number(line.toolUnitId) : item.toolUnitId;
          db.update('bookingItems', item.id, { toolUnitId: unitId, handoverAt: iso(at) });
          db.update('toolUnits', unitId, { status: 'RENTED' });
          db.insert('inspections', {
            bookingItemId: item.id,
            handoverImageUrl: fileUrl(images[idx], 'inspections'),
            handoverNotes: line.notes?.trim() || null,
            handoverAdminId: admin.id,
            handoverAt: iso(at),
            returnImageUrl: null,
            returnNotes: null,
            returnAdminId: null,
            returnAt: null,
          });
          const unit = db.findById('toolUnits', unitId);
          if (unit.ownerId && unit.ownerCommissionRate !== null) {
            db.insert('ownerEarnings', {
              ownerId: unit.ownerId,
              bookingItemId: item.id,
              amount: (item.priceAtBooking * unit.ownerCommissionRate) / 100,
              commissionRateAtBooking: unit.ownerCommissionRate,
              status: 'PENDING',
              paidAt: null,
              createdAt: iso(at),
            });
          }
        });
        handoverPayments(booking).forEach((p) =>
          recordPayment({ ...p, bookingId: booking.id, adminId: admin.id }),
        );
        return db.update('bookings', booking.id, {
          status: 'ACTIVE',
          startTime: iso(at),
          endTime: iso(at + bookedLengthMs(booking)),
        });
      });
      return ok(adminBookingBe(updated));
    }),
  ),

  // Return of one line (C13, C23, C30, C31, C53, C56, C72): multipart with its image.
  route(
    'post',
    '/admin/bookings/:id/items/:itemId/return',
    withLine(async ({ request, booking, item, admin }) => {
      if (booking.status !== 'ACTIVE') return nest(400, 'الإرجاع لحجز جارٍ فقط.');
      if (lineClosed(item)) return nest(409, 'سُجّل إرجاع هذه الأداة من قبل.');
      const { fields, files } = await readForm(request);
      if (!['NONE', 'MINOR', 'MAJOR'].includes(fields.damageLevel)) {
        return nest(400, 'اختر مستوى الضرر.');
      }
      if (!files.image?.length) return nest(400, 'صورة الإرجاع مطلوبة.');
      const collection = booking.returnMethod === 'COLLECTION';
      const actual =
        collection && fields.actualReturnTime ? Date.parse(fields.actualReturnTime) : nowMs();
      if (Number.isNaN(actual)) return nest(400, 'وقت الإرجاع غير صالح.');
      if (actual > nowMs() + 60_000) return nest(400, 'وقت الإرجاع في المستقبل.');
      const updated = db.transaction(() => {
        const lateFee = lateFeeFor(Date.parse(booking.endTime), actual, item.dailyPriceAtBooking);
        const refund = depositRefundFor(
          fields.damageLevel,
          item.protectionFeeAtBooking,
          item.depositAmountAtBooking,
        );
        db.update('bookingItems', item.id, {
          damageLevel: fields.damageLevel,
          actualReturnTime: iso(actual),
          lateFee: roundTo5(lateFee),
          depositRefund: roundTo5(refund),
        });
        const inspection = db.find('inspections', (i) => i.bookingItemId === item.id);
        const patch = {
          returnImageUrl: fileUrl(files.image[0], 'inspections'),
          returnNotes: fields.notes?.trim() || null,
          returnAdminId: admin.id,
          returnAt: mockClock.iso(),
        };
        if (inspection) db.update('inspections', inspection.id, patch);
        else db.insert('inspections', { bookingItemId: item.id, ...patch });
        // C98: the unit is available again; the admin changes it by hand if needed.
        if (item.toolUnitId) db.update('toolUnits', item.toolUnitId, { status: 'AVAILABLE' });
        const base = { bookingId: booking.id, adminId: admin.id };
        recordPayment({ ...base, type: 'LATE_FEE', amount: roundTo5(lateFee) });
        recordPayment({ ...base, type: 'DEPOSIT_REFUND', amount: roundTo5(refund) });
        return closeIfDone(booking);
      });
      return ok(adminBookingBe(updated));
    }),
  ),

  // Lost or stolen (C26 superseded by the backend): the deposit is kept, no late fee.
  route(
    'post',
    '/admin/bookings/:id/items/:itemId/lost',
    withLine(async ({ request, booking, item }) => {
      if (booking.status !== 'ACTIVE') return nest(400, 'لحجز جارٍ فقط.');
      if (lineClosed(item)) return nest(409, 'أُغلق هذا السطر من قبل.');
      const { fields } = await readForm(request);
      const updated = db.transaction(() => {
        db.update('bookingItems', item.id, {
          lostAt: mockClock.iso(),
          lostNotes: fields.notes?.trim() || null,
          lateFee: 0,
          depositRefund: 0,
        });
        if (item.toolUnitId) db.update('toolUnits', item.toolUnitId, { status: 'LOST' });
        return closeIfDone(booking);
      });
      return ok(adminBookingBe(updated));
    }),
  ),

  route(
    'patch',
    '/admin/bookings/:id/cancel',
    withBooking(async ({ request, booking, admin }) => {
      if (booking.status !== 'CONFIRMED') return nest(400, 'الإلغاء قبل التسليم فقط.');
      const { cancelReason } = await readJson(request);
      if (
        !['TOOL_UNAVAILABLE', 'DELIVERY_NOT_POSSIBLE', 'CUSTOMER_REQUEST'].includes(cancelReason)
      ) {
        return nest(400, 'اختر سبب الإلغاء.');
      }
      return ok(
        adminBookingBe(cancelBooking(booking, { reason: cancelReason, byUserId: admin.id })),
      );
    }),
  ),

  // No-show (C40, C41): CANCELLED with reason NO_SHOW, and the customer's counter goes up.
  route(
    'patch',
    '/admin/bookings/:id/no-show',
    withBooking(({ booking, admin }) => {
      if (booking.status !== 'CONFIRMED') return nest(400, 'عدم الحضور لحجز مؤكَّد فقط.');
      const updated = db.transaction(() => {
        const customer = db.findById('users', booking.customerId);
        db.update('users', customer.id, { noShowCount: (customer.noShowCount ?? 0) + 1 });
        return cancelBooking(booking, { reason: 'NO_SHOW', byUserId: admin.id });
      });
      return ok(adminBookingBe(updated));
    }),
  ),

  // ── Technician assignments (§7) ────────────────────────────────────────────────────────
  route('get', '/admin/technician-assignments/balances', () => {
    const owed = new Map();
    db.filter('technicianAssignments', (t) => t.status === 'COMPLETED' && !t.paidAt).forEach(
      (t) => {
        const row = owed.get(t.technicianId) ?? { pendingTotal: 0, pendingCount: 0 };
        owed.set(t.technicianId, {
          pendingTotal: row.pendingTotal + technicianShare(t),
          pendingCount: row.pendingCount + 1,
        });
      },
    );
    return ok(
      [...owed].map(([technicianId, row]) => ({
        technicianId,
        technician: person(db.findById('users', technicianId)),
        ...row,
      })),
    );
  }),

  route('post', '/admin/technician-assignments/pay', async ({ request, admin }) => {
    const { technicianId, assignmentIds } = await readJson(request);
    const result = db.transaction(() => {
      const due = db
        .filter('technicianAssignments', (t) => String(t.technicianId) === String(technicianId))
        .filter((t) => t.status === 'COMPLETED' && !t.paidAt)
        .filter((t) => !assignmentIds?.length || assignmentIds.map(String).includes(String(t.id)));
      if (!due.length) return { error: nest(409, 'لا مستحقات غير مصروفة لهذا الفني.') };
      const at = mockClock.iso();
      due.forEach((t) => db.update('technicianAssignments', t.id, { paidAt: at }));
      const payment = recordPayment({
        type: 'TECHNICIAN_PAYOUT',
        amount: roundTo5(due.reduce((a, t) => a + technicianShare(t), 0)),
        adminId: admin.id,
        recipientUserId: Number(technicianId),
      });
      return { payment };
    });
    return result.error ?? ok(paymentBe(result.payment), 201);
  }),

  route('get', '/admin/technician-assignments', ({ url }) => {
    const status = url.searchParams.get('status');
    const technicianId = url.searchParams.get('technicianId');
    const rows = db
      .filter('technicianAssignments', (t) => !status || t.status === status)
      .filter((t) => !technicianId || String(t.technicianId) === technicianId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map(assignmentBe);
    return ok(pageOf(rows, url));
  }),

  route('get', '/admin/technician-assignments/:id', ({ params }) => {
    const t = db.findById('technicianAssignments', params.id);
    return t ? ok(assignmentBe(t)) : notFound('هذا الطلب');
  }),

  route('patch', '/admin/technician-assignments/:id/reopen', ({ params }) => {
    const t = db.findById('technicianAssignments', params.id);
    if (!t) return notFound('هذا الطلب');
    if (t.status !== 'ACCEPTED') return nest(400, 'يُعاد فتح الطلب المقبول فقط.');
    return ok(
      assignmentBe(
        db.update('technicianAssignments', t.id, {
          status: 'OPEN',
          technicianId: null,
          acceptedAt: null,
        }),
      ),
    );
  }),

  // ── Owner earnings (§9) ────────────────────────────────────────────────────────────────
  route('get', '/admin/owner-earnings/balances', () => {
    const owed = new Map();
    db.filter('ownerEarnings', (e) => e.status === 'PENDING').forEach((e) => {
      const row = owed.get(e.ownerId) ?? { pendingTotal: 0, pendingCount: 0 };
      owed.set(e.ownerId, {
        pendingTotal: row.pendingTotal + e.amount,
        pendingCount: row.pendingCount + 1,
      });
    });
    return ok(
      [...owed].map(([ownerId, row]) => ({
        ownerId,
        owner: person(db.findById('users', ownerId)),
        ...row,
      })),
    );
  }),

  route('post', '/admin/owner-earnings/pay', async ({ request, admin }) => {
    const { ownerId, earningIds } = await readJson(request);
    const result = db.transaction(() => {
      if (earningIds?.length) {
        const rows = earningIds.map((id) => db.findById('ownerEarnings', id));
        if (rows.some((r) => !r)) return { error: notFound('بعض الأرباح') };
        if (rows.some((r) => r.status !== 'PENDING')) {
          return { error: nest(409, 'بعض هذه الأرباح صُرف من قبل.') };
        }
        if (rows.some((r) => String(r.ownerId) !== String(ownerId))) {
          return { error: nest(400, 'اختر أرباح مالك واحد في كل صرف.') };
        }
      }
      const due = db
        .filter('ownerEarnings', (e) => String(e.ownerId) === String(ownerId))
        .filter((e) => e.status === 'PENDING')
        .filter((e) => !earningIds?.length || earningIds.map(String).includes(String(e.id)));
      if (!due.length) return { error: nest(409, 'لا أرباح مستحقة لهذا المالك.') };
      const at = mockClock.iso();
      due.forEach((e) => db.update('ownerEarnings', e.id, { status: 'PAID', paidAt: at }));
      const payment = recordPayment({
        type: 'OWNER_PAYOUT',
        amount: roundTo5(due.reduce((a, e) => a + e.amount, 0)),
        adminId: admin.id,
        recipientUserId: Number(ownerId),
      });
      return { payment };
    });
    return result.error ?? ok(paymentBe(result.payment), 201);
  }),

  route('get', '/admin/owner-earnings', ({ url }) => {
    const ownerId = url.searchParams.get('ownerId');
    const status = url.searchParams.get('status');
    const rows = db
      .filter('ownerEarnings', (e) => !ownerId || String(e.ownerId) === ownerId)
      .filter((e) => !status || e.status === status)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((e) => ({ ...earningView(e), commissionRateAtBooking: e.commissionRateAtBooking }));
    return ok(pageOf(rows, url));
  }),

  // ── Payments (§10) ─────────────────────────────────────────────────────────────────────
  route('get', '/payments/summary', ({ url }) => {
    const range = dayBounds(url);
    const rows = db.filter('payments', (p) => inRange(range, p.createdAt));
    const OUT = new Set(['DEPOSIT_REFUND', 'TECHNICIAN_PAYOUT', 'OWNER_PAYOUT']);
    const cashIn = rows.filter((p) => !OUT.has(p.type)).reduce((a, p) => a + p.amount, 0);
    const cashOut = rows.filter((p) => OUT.has(p.type)).reduce((a, p) => a + p.amount, 0);
    const byType = {};
    rows.forEach((p) => {
      byType[p.type] = (byType[p.type] ?? 0) + p.amount;
    });
    return ok({ cashIn, cashOut, net: cashIn - cashOut, byType });
  }),

  route('get', '/payments', ({ url }) => {
    const q = (k) => url.searchParams.get(k);
    const range = dayBounds(url);
    const rows = db
      .filter('payments', (p) => !q('type') || p.type === q('type'))
      .filter((p) => !q('bookingId') || String(p.bookingId) === q('bookingId'))
      .filter((p) => !q('recipientUserId') || String(p.recipientUserId) === q('recipientUserId'))
      .filter((p) => inRange(range, p.createdAt))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
      .map(paymentBe);
    return ok(pageOf(rows, url));
  }),

  // ── Units and tools ────────────────────────────────────────────────────────────────────
  route('patch', '/admin/tool-units/:id/status', async ({ request, params }) => {
    const unit = db.findById('toolUnits', params.id);
    if (!unit) return notFound('القطعة');
    const { status } = await readJson(request);
    if (!['AVAILABLE', 'MAINTENANCE', 'LOST'].includes(status)) return nest(400, 'حالة غير صالحة.');
    if (unit.status === 'RENTED') return nest(409, 'القطعة عند زبون: تتغير حالتها بالإرجاع.');
    const updated = db.update('toolUnits', unit.id, { status });
    return ok({ id: updated.id, code: updated.code, status: updated.status });
  }),

  route('get', '/admin/tools/:id/safety-video-qr', ({ params }) => {
    const tool = db.findById('tools', params.id);
    if (!tool) return notFound('الأداة');
    if (!tool.safetyVideoUrl) return nest(400, 'لا فيديو استخدام آمن لهذه الأداة.');
    return ok({ safetyVideoUrl: tool.safetyVideoUrl, qrCodeBase64: QR_PNG });
  }),
];
