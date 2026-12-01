import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import {
  HOUR_MS,
  bookingTotals,
  depositRefundFor,
  findFreeUnit,
  lateFeeFor,
  technicianRequestStatus,
} from '../rules/booking';
import { roundTo5 } from '../rules/money';
import { cancelBooking } from './bookings';
import { authenticate, readJson } from './guard';
import { API, error, json, paged, withMockBehaviour } from './respond';
import { bookingItemView, customerBookingView, internals } from './views';

/**
 * Admin daily operations (docs/api-contract.md §3.6; C3, C5, C9, C13, C17, C21, C23, C28,
 * C29, C30, C31, C35, C36, C38, C40–C42, C45, C53–C58, C62, C64, C69; OQ-01, OQ-23, OQ-26).
 */
const ADMIN = ['ADMIN'];
const LOCKING = new Set(['CONFIRMED', 'ACTIVE']);
const PHONE = /^09\d{8}$/;
const ENDING_SOON_MS = 3 * HOUR_MS; // C29: call the customer shortly before the end.
const DAMASCUS_OFFSET_MS = 3 * HOUR_MS; // Asia/Damascus is UTC+3 all year.

const fail = (status, code, message, fields) => error(status, code, message, fields);
const invalidState = (message = 'هذا الإجراء لا يناسب حالة الحجز الحالية.') =>
  fail(422, 'INVALID_STATE', message);

function guard(request) {
  return authenticate(request, ADMIN);
}

function itemsOf(bookingId) {
  return db.filter('bookingItems', (bi) => bi.bookingId === bookingId);
}

/** Booking as the admin sees it: customer, units, inspection photos and notes. */
export function adminBookingView(booking) {
  const base = customerBookingView(db, booking);
  const customer = db.findById('users', booking.customerId);
  return {
    ...base,
    // The admin sees the computed UNFULFILLED state (C17).
    technicianRequest: internals.technicianRequestView(db, booking, { computed: true }),
    customer: { id: customer.id, fullName: customer.fullName ?? null, phone: customer.phone },
    items: itemsOf(booking.id).map((item) => {
      const inspection = db.find('inspections', (i) => i.bookingItemId === item.id);
      return {
        ...bookingItemView(db, booking, item, { withUnit: true }),
        handoverImageUrl: inspection?.handoverImageUrl ?? null,
        handoverNotes: inspection?.handoverNotes ?? null,
        returnImageUrl: inspection?.returnImageUrl ?? null,
        returnNotes: inspection?.returnNotes ?? null,
      };
    }),
  };
}

function dashboardEntry(booking, note) {
  const customer = db.findById('users', booking.customerId);
  return {
    bookingId: booking.id,
    code: booking.code,
    status: booking.status,
    customerName: customer?.fullName ?? null,
    customerPhone: customer?.phone,
    startTime: booking.startTime,
    endTime: booking.endTime,
    deliveryMethod: booking.deliveryMethod,
    returnMethod: booking.returnMethod,
    ...(note ? { note } : {}),
  };
}

/** Start and end of "today" in Damascus, as epoch ms. */
function todayRange(nowMs) {
  const local = new Date(nowMs + DAMASCUS_OFFSET_MS);
  local.setUTCHours(0, 0, 0, 0);
  const start = local.getTime() - DAMASCUS_OFFSET_MS;
  return [start, start + 24 * HOUR_MS];
}

const UNIT_NOTE = { MAINTENANCE: 'في الصيانة', LOST: 'مفقودة' };

/**
 * Future CONFIRMED bookings that cannot go ahead as planned (C28, C38): their unit is in
 * MAINTENANCE or LOST, or is still out with an overdue booking that blocks the start.
 */
export function affectedBookings(nowMs) {
  const result = [];
  const overdueUnits = new Map();
  db.filter('bookings', (b) => b.status === 'ACTIVE' && Date.parse(b.endTime) < nowMs).forEach(
    (b) => itemsOf(b.id).forEach((i) => i.toolUnitId && overdueUnits.set(i.toolUnitId, b)),
  );
  db.filter('bookings', (b) => b.status === 'CONFIRMED').forEach((b) => {
    const notes = [];
    itemsOf(b.id).forEach((item) => {
      const unit = item.toolUnitId ? db.findById('toolUnits', item.toolUnitId) : null;
      if (!unit) return;
      if (UNIT_NOTE[unit.status]) notes.push(`القطعة ${unit.code} ${UNIT_NOTE[unit.status]}`);
      else if (overdueUnits.has(unit.id))
        notes.push(`القطعة ${unit.code} لم تُرجع بعد من حجز متأخر`);
    });
    if (notes.length) result.push(dashboardEntry(b, notes.join('، ')));
  });
  return result.sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
}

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

/** Payments collected at handover (C3, C21): each rounded to 5 (C33). OQ-06 types. */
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

/** Units the admin may hand over for a line: free for the period, same model (OQ-01). */
function unitOptions(booking, item) {
  const start = Date.parse(booking.startTime);
  const end = Date.parse(booking.endTime);
  const taken = new Set(
    itemsOf(booking.id)
      .filter((i) => i.id !== item.id && i.toolUnitId)
      .map((i) => i.toolUnitId),
  );
  const options = [];
  db.filter('toolUnits', (u) => u.toolId === item.toolId && u.status === 'AVAILABLE').forEach(
    (u) => {
      if (taken.has(u.id)) return;
      const free = findFreeUnit(
        db,
        item.toolId,
        start,
        end,
        new Set(
          db.filter('toolUnits', (x) => x.toolId === item.toolId && x.id !== u.id).map((x) => x.id),
        ),
        booking.id,
      );
      if (free?.id === u.id || u.id === item.toolUnitId) options.push({ id: u.id, code: u.code });
    },
  );
  return options;
}

function returnLines(booking, items) {
  const stored = itemsOf(booking.id);
  return items.map((input) => {
    const item = stored.find((i) => String(i.id) === String(input.bookingItemId));
    const tool = db.findById('tools', item.toolId);
    const actual = Date.parse(input.actualReturnTime);
    const lateMs = Math.max(0, actual - Date.parse(booking.endTime));
    return {
      item,
      view: {
        bookingItemId: item.id,
        toolName: tool.name,
        actualReturnTime: new Date(actual).toISOString(),
        lateMinutes: Math.floor(lateMs / 60_000),
        lateFee: lateFeeFor(Date.parse(booking.endTime), actual, item.dailyPriceAtBooking),
        damageLevel: input.damageLevel,
        depositAmount: item.depositAmountAtBooking,
        depositRefund: depositRefundFor(
          input.damageLevel,
          item.protectionFeeAtBooking,
          item.depositAmountAtBooking,
        ),
      },
    };
  });
}

/** Validates return lines: every line once, a damage level, a time not before handover. */
function validateReturnItems(booking, items, { requireImage }) {
  const stored = itemsOf(booking.id);
  if (!Array.isArray(items) || items.length !== stored.length) {
    return fail(422, 'VALIDATION_ERROR', 'أدخل بيانات الإرجاع لكل أدوات الحجز.');
  }
  const fields = {};
  items.forEach((input, idx) => {
    const item = stored.find((i) => String(i.id) === String(input?.bookingItemId));
    if (!item) {
      fields[`items.${idx}`] = 'سطر غير معروف.';
      return;
    }
    if (!['NONE', 'MINOR', 'MAJOR'].includes(input.damageLevel))
      fields[`items.${idx}.damageLevel`] = 'اختر مستوى الضرر.';
    const actual = Date.parse(input.actualReturnTime ?? '');
    const handoverAt = db.find('inspections', (i) => i.bookingItemId === item.id)?.handoverAt;
    if (Number.isNaN(actual)) fields[`items.${idx}.actualReturnTime`] = 'أدخل وقت الإرجاع.';
    else if (handoverAt && actual < Date.parse(handoverAt)) {
      fields[`items.${idx}.actualReturnTime`] = 'وقت الإرجاع قبل وقت التسليم.';
    } else if (actual > mockClock.nowMs() + 60_000) {
      fields[`items.${idx}.actualReturnTime`] = 'وقت الإرجاع في المستقبل.';
    }
    if (requireImage && !db.findById('media', input.imageId))
      fields[`items.${idx}.imageId`] = 'صورة الإرجاع مطلوبة.';
  });
  return Object.keys(fields).length
    ? fail(422, 'VALIDATION_ERROR', 'بعض بيانات الإرجاع غير مكتملة.', fields)
    : null;
}

function findBooking(params) {
  return db.findById('bookings', params.id);
}

function techRequestView(t) {
  const booking = db.findById('bookings', t.bookingId);
  const tech = t.technicianId ? db.findById('users', t.technicianId) : null;
  const paid = db.find(
    'payments',
    (p) => p.type === 'TECHNICIAN_PAYOUT' && p.bookingId === t.bookingId,
  );
  return {
    id: t.id,
    bookingId: t.bookingId,
    bookingCode: booking.code,
    status: technicianRequestStatus(t, booking, mockClock.nowMs()),
    startTime: booking.startTime,
    technician: tech ? { id: tech.id, fullName: tech.fullName ?? null, phone: tech.phone } : null,
    technicianFee: t.technicianFee,
    commissionRateAtBooking: t.commissionRateAtBooking,
    payoutAmount: roundTo5((t.technicianFee * t.commissionRateAtBooking) / 100), // C64
    paidOut: Boolean(paid),
    acceptedAt: t.acceptedAt ?? null,
    completedAt: t.completedAt ?? null,
  };
}

export const adminOperationHandlers = [
  http.post(
    `${API}/media`,
    withMockBehaviour(async ({ request }) => {
      const auth = authenticate(request);
      if (auth.response) return auth.response;
      let file = null;
      let hasFilePart = false;
      try {
        file = (await request.clone().formData()).get('file');
        hasFilePart = Boolean(file) && typeof file !== 'string';
      } catch {
        // Test environments (jsdom File vs undici) cannot parse the multipart body:
        // accept it when it carries a file part.
        hasFilePart = /name="file"; filename=/.test(await request.text());
      }
      if (!hasFilePart) {
        return fail(422, 'VALIDATION_ERROR', 'اختر صورة.', { file: 'الصورة مطلوبة.' });
      }
      // Object URLs live for the session only: enough for a mock.
      const url =
        file && typeof file !== 'string' && typeof URL.createObjectURL === 'function'
          ? URL.createObjectURL(file)
          : `mock://media/${Date.now()}`;
      const media = db.insert('media', {
        url,
        createdAt: mockClock.iso(),
        uploadedByUserId: auth.user.id,
      });
      return json({ id: media.id, url: media.url }, { status: 201 });
    }),
  ),

  http.get(
    `${API}/admin/dashboard`,
    withMockBehaviour(({ request }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const now = mockClock.nowMs();
      const [dayStart, dayEnd] = todayRange(now);
      const inToday = (iso) => Date.parse(iso) >= dayStart && Date.parse(iso) < dayEnd;
      const by = (field) => (a, b) => Date.parse(a[field]) - Date.parse(b[field]);
      const bookings = db.table('bookings');
      return json({
        todayHandovers: bookings
          .filter((b) => b.status === 'CONFIRMED' && inToday(b.startTime))
          .sort(by('startTime'))
          .map((b) => dashboardEntry(b)),
        todayReturns: bookings
          .filter(
            (b) => b.status === 'ACTIVE' && inToday(b.endTime) && Date.parse(b.endTime) >= now,
          )
          .sort(by('endTime'))
          .map((b) => dashboardEntry(b)),
        overdue: bookings
          .filter((b) => b.status === 'ACTIVE' && Date.parse(b.endTime) < now)
          .sort(by('endTime'))
          .map((b) => dashboardEntry(b)),
        endingSoon: bookings
          .filter(
            (b) =>
              b.status === 'ACTIVE' &&
              Date.parse(b.endTime) >= now &&
              Date.parse(b.endTime) - now <= ENDING_SOON_MS,
          )
          .sort(by('endTime'))
          .map((b) => dashboardEntry(b)),
        affectedBookings: affectedBookings(now),
        unfulfilledTechRequests: db
          .filter('technicianAssignments', (t) => {
            const b = db.findById('bookings', t.bookingId);
            return technicianRequestStatus(t, b, now) === 'UNFULFILLED' && LOCKING.has(b.status);
          })
          .map((t) => {
            const b = db.findById('bookings', t.bookingId);
            return { requestId: t.id, bookingId: b.id, code: b.code, startTime: b.startTime };
          }),
      });
    }),
  ),

  http.get(
    `${API}/admin/bookings`,
    withMockBehaviour(({ request }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const url = new URL(request.url);
      const status = url.searchParams.get('status');
      const code = url.searchParams.get('code')?.trim().toUpperCase();
      const phone = url.searchParams.get('phone')?.trim();
      const from = url.searchParams.get('from');
      const to = url.searchParams.get('to');
      const fromMs = from ? Date.parse(`${from}T00:00:00+03:00`) : null;
      const toMs = to ? Date.parse(`${to}T00:00:00+03:00`) + 24 * HOUR_MS : null;
      const rows = db
        .filter('bookings', (b) => !status || b.status === status)
        .filter((b) => !code || b.code.toUpperCase().includes(code))
        .filter((b) => !phone || db.findById('users', b.customerId)?.phone.includes(phone))
        .filter((b) => fromMs === null || Date.parse(b.startTime) >= fromMs)
        .filter((b) => toMs === null || Date.parse(b.startTime) < toMs)
        .sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime))
        .map((b) => {
          const customer = db.findById('users', b.customerId);
          return {
            id: b.id,
            code: b.code,
            status: b.status,
            rentalType: b.rentalType,
            startTime: b.startTime,
            endTime: b.endTime,
            itemCount: itemsOf(b.id).length,
            payableAtHandover: bookingTotals(db, b).payableAtHandover,
            customer: {
              id: customer.id,
              fullName: customer.fullName ?? null,
              phone: customer.phone,
            },
            deliveryMethod: b.deliveryMethod,
            returnMethod: b.returnMethod,
          };
        });
      return json(
        paged(rows, {
          page: url.searchParams.get('page'),
          pageSize: url.searchParams.get('pageSize'),
        }),
      );
    }),
  ),

  http.get(
    `${API}/admin/bookings/:id`,
    withMockBehaviour(({ request, params }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const booking = findBooking(params);
      return booking
        ? json(adminBookingView(booking))
        : fail(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
    }),
  ),

  http.put(
    `${API}/admin/bookings/:id/driver`,
    withMockBehaviour(async ({ request, params }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const booking = findBooking(params);
      if (!booking) return fail(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
      const delivery = db.find('bookingDeliveries', (d) => d.bookingId === booking.id);
      if (!delivery || !LOCKING.has(booking.status)) {
        return invalidState('بيانات السائق للحجوزات المؤكدة أو الجارية مع توصيل أو استلام فقط.');
      }
      const { driverName, driverPhone } = await readJson(request);
      const fields = {};
      if (!String(driverName ?? '').trim()) fields.driverName = 'اكتب اسم السائق.';
      if (!PHONE.test(String(driverPhone ?? '')))
        fields.driverPhone = 'رقم سوري يبدأ بـ 09 من 10 أرقام.';
      if (Object.keys(fields).length)
        return fail(422, 'VALIDATION_ERROR', 'بيانات السائق غير صالحة.', fields);
      db.update('bookingDeliveries', delivery.id, { driverName: driverName.trim(), driverPhone });
      return json(adminBookingView(booking));
    }),
  ),

  http.post(
    `${API}/admin/bookings/:id/handover/preview`,
    withMockBehaviour(async ({ request, params }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const booking = findBooking(params);
      if (!booking) return fail(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
      if (booking.status !== 'CONFIRMED') return invalidState('التسليم لحجز مؤكَّد فقط.');
      const body = await readJson(request);
      const chosen = new Map((body.items ?? []).map((i) => [String(i.bookingItemId), i.unitId]));
      const items = itemsOf(booking.id).map((item) => {
        const unitId = chosen.get(String(item.id)) ?? item.toolUnitId;
        const unit = unitId ? db.findById('toolUnits', unitId) : null;
        const options = unitOptions(booking, item);
        return {
          bookingItemId: item.id,
          toolName: db.findById('tools', item.toolId).name,
          unitId: unit?.id ?? null,
          unitCode: unit?.code ?? null,
          ...(options.length > 1 || !unit ? { unitOptions: options } : {}),
        };
      });
      return json({
        items,
        payments: handoverPayments(booking),
        payableAtHandover: bookingTotals(db, booking).payableAtHandover,
      });
    }),
  ),

  http.post(
    `${API}/admin/bookings/:id/handover`,
    withMockBehaviour(async ({ request, params }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const booking = findBooking(params);
      if (!booking) return fail(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
      if (booking.status !== 'CONFIRMED') return invalidState('التسليم لحجز مؤكَّد فقط.');
      const body = await readJson(request);
      const stored = itemsOf(booking.id);
      if (body.confirmCashReceived !== true) {
        return fail(422, 'VALIDATION_ERROR', 'أكّد استلام المبلغ.', {
          confirmCashReceived: 'مطلوب.',
        });
      }
      const fields = {};
      stored.forEach((item, idx) => {
        const input = (body.items ?? []).find((i) => String(i.bookingItemId) === String(item.id));
        if (!input || !db.findById('media', input.imageId))
          fields[`items.${idx}.imageId`] = 'صورة التسليم مطلوبة.'; // C69
        if (
          input?.unitId &&
          !unitOptions(booking, item).some((u) => String(u.id) === String(input.unitId))
        ) {
          fields[`items.${idx}.unitId`] = 'القطعة غير متاحة.';
        }
      });
      if (Object.keys(fields).length) {
        return fail(422, 'VALIDATION_ERROR', 'أرفق صورة تسليم لكل أداة.', fields);
      }
      const updated = db.transaction(() => {
        const at = mockClock.iso();
        stored.forEach((item) => {
          const input = body.items.find((i) => String(i.bookingItemId) === String(item.id));
          const unitId = input.unitId ? Number(input.unitId) : item.toolUnitId;
          if (unitId !== item.toolUnitId)
            db.update('bookingItems', item.id, { toolUnitId: unitId });
          db.update('toolUnits', unitId, { status: 'RENTED' }); // C5
          db.insert('inspections', {
            bookingItemId: item.id,
            handoverImageUrl: db.findById('media', input.imageId).url,
            handoverNotes: input.notes?.trim() || null,
            handoverAdminId: auth.user.id,
            handoverAt: at,
            returnImageUrl: null,
            returnNotes: null,
            returnAdminId: null,
            returnAt: null,
          });
          // C62: the owner's earning is due at handover, on the line's rent.
          const unit = db.findById('toolUnits', unitId);
          if (unit.ownerId && unit.ownerCommissionRate !== null) {
            db.insert('ownerEarnings', {
              ownerId: unit.ownerId,
              bookingItemId: item.id,
              amount: (item.priceAtBooking * unit.ownerCommissionRate) / 100,
              commissionRateAtBooking: unit.ownerCommissionRate,
              status: 'PENDING',
              paidAt: null,
              createdAt: at,
            });
          }
        });
        handoverPayments(booking).forEach((p) =>
          recordPayment({ ...p, bookingId: booking.id, adminId: auth.user.id }),
        );
        return db.update('bookings', booking.id, { status: 'ACTIVE' });
      });
      return json(adminBookingView(updated));
    }),
  ),

  http.post(
    `${API}/admin/bookings/:id/return/preview`,
    withMockBehaviour(async ({ request, params }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const booking = findBooking(params);
      if (!booking) return fail(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
      if (booking.status !== 'ACTIVE') return invalidState('الإرجاع لحجز جارٍ فقط.');
      const { items } = await readJson(request);
      const invalid = validateReturnItems(booking, items, { requireImage: false });
      if (invalid) return invalid;
      const lines = returnLines(booking, items).map((l) => l.view);
      const late = roundTo5(lines.reduce((a, l) => a + l.lateFee, 0));
      const refund = roundTo5(lines.reduce((a, l) => a + l.depositRefund, 0));
      return json({
        items: lines,
        payments: [
          { type: 'LATE_FEE', amount: late },
          { type: 'DEPOSIT_REFUND', amount: refund },
        ].filter((p) => p.amount > 0),
        lateFeeToCollect: late,
        depositToRefund: refund,
      });
    }),
  ),

  http.post(
    `${API}/admin/bookings/:id/return`,
    withMockBehaviour(async ({ request, params }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const booking = findBooking(params);
      if (!booking) return fail(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
      if (booking.status !== 'ACTIVE') return invalidState('الإرجاع لحجز جارٍ فقط.');
      const body = await readJson(request);
      if (body.confirmSettlement !== true) {
        return fail(422, 'VALIDATION_ERROR', 'أكّد التسوية.', { confirmSettlement: 'مطلوب.' });
      }
      const invalid = validateReturnItems(booking, body.items, { requireImage: true });
      if (invalid) return invalid;
      const lines = returnLines(booking, body.items);
      const maintenanceUnits = [];
      const updated = db.transaction(() => {
        lines.forEach(({ item, view }, idx) => {
          const input = body.items[idx];
          db.update('bookingItems', item.id, {
            damageLevel: view.damageLevel,
            actualReturnTime: view.actualReturnTime,
          });
          const inspection = db.find('inspections', (i) => i.bookingItemId === item.id);
          const patch = {
            returnImageUrl: db.findById('media', input.imageId).url,
            returnNotes: input.notes?.trim() || null,
            returnAdminId: auth.user.id,
            returnAt: mockClock.iso(),
          };
          if (inspection) db.update('inspections', inspection.id, patch);
          else db.insert('inspections', { bookingItemId: item.id, ...patch });
          // OQ-23: MAJOR damage sends the unit to maintenance; otherwise it is available.
          if (item.toolUnitId) {
            const status = view.damageLevel === 'MAJOR' ? 'MAINTENANCE' : 'AVAILABLE';
            db.update('toolUnits', item.toolUnitId, { status });
            if (status === 'MAINTENANCE') maintenanceUnits.push(item.toolUnitId);
          }
        });
        const late = roundTo5(lines.reduce((a, l) => a + l.view.lateFee, 0));
        const refund = roundTo5(lines.reduce((a, l) => a + l.view.depositRefund, 0));
        recordPayment({
          bookingId: booking.id,
          type: 'LATE_FEE',
          amount: late,
          adminId: auth.user.id,
        }); // C36
        recordPayment({
          bookingId: booking.id,
          type: 'DEPOSIT_REFUND',
          amount: refund,
          adminId: auth.user.id,
        });
        return db.update('bookings', booking.id, { status: 'RETURNED' });
      });
      const affected = affectedBookings(mockClock.nowMs()).filter((entry) =>
        itemsOf(entry.bookingId).some((i) => maintenanceUnits.includes(i.toolUnitId)),
      );
      return json({
        booking: adminBookingView(updated),
        ...(affected.length
          ? {
              affectedBookings: affected.map((entry) => ({
                bookingId: entry.bookingId,
                code: entry.code,
                status: entry.status,
                startTime: entry.startTime,
                endTime: entry.endTime,
                customerName: entry.customerName,
                customerPhone: entry.customerPhone,
              })),
            }
          : {}),
      });
    }),
  ),

  http.post(
    `${API}/admin/bookings/:id/cancel`,
    withMockBehaviour(async ({ request, params }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const booking = findBooking(params);
      if (!booking) return fail(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
      if (booking.status !== 'CONFIRMED') return invalidState('الإلغاء قبل التسليم فقط.');
      const { reason } = await readJson(request);
      if (!['TOOL_UNAVAILABLE', 'DELIVERY_NOT_POSSIBLE', 'CUSTOMER_REQUEST'].includes(reason)) {
        return fail(422, 'VALIDATION_ERROR', 'اختر سبب الإلغاء.', { reason: 'السبب مطلوب.' });
      }
      return json(adminBookingView(cancelBooking(booking, { reason, byUserId: auth.user.id })));
    }),
  ),

  http.post(
    `${API}/admin/bookings/:id/no-show`,
    withMockBehaviour(({ request, params }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const booking = findBooking(params);
      if (!booking) return fail(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
      if (booking.status !== 'CONFIRMED') return invalidState('عدم الحضور لحجز مؤكَّد فقط.');
      cancelBooking(booking, { reason: 'NO_SHOW', byUserId: auth.user.id });
      // OQ-05: NO_SHOW is a booking state; the tools are freed (C41).
      return json(adminBookingView(db.update('bookings', booking.id, { status: 'NO_SHOW' })));
    }),
  ),

  http.get(
    `${API}/admin/technician-requests`,
    withMockBehaviour(({ request }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const url = new URL(request.url);
      const status = url.searchParams.get('status');
      const rows = db
        .table('technicianAssignments')
        .map(techRequestView)
        .filter((r) => !status || r.status === status)
        .sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime));
      return json(
        paged(rows, {
          page: url.searchParams.get('page'),
          pageSize: url.searchParams.get('pageSize'),
        }),
      );
    }),
  ),

  http.post(
    `${API}/admin/technician-requests/:id/payout`,
    withMockBehaviour(({ request, params }) => {
      const auth = guard(request);
      if (auth.response) return auth.response;
      const result = db.transaction(() => {
        const t = db.findById('technicianAssignments', params.id);
        if (!t) return { error: fail(404, 'NOT_FOUND', 'لم نجد هذا الطلب.') };
        if (t.status !== 'COMPLETED') return { error: invalidState('الصرف للطلبات المنفذة فقط.') };
        const view = techRequestView(t);
        if (view.paidOut)
          return { error: fail(409, 'ALREADY_PAID', 'صُرف مستحق هذا الطلب من قبل.') };
        const payment = recordPayment({
          bookingId: t.bookingId,
          type: 'TECHNICIAN_PAYOUT',
          amount: view.payoutAmount,
          adminId: auth.user.id,
          recipientUserId: t.technicianId,
        });
        return { payment };
      });
      if (result.error) return result.error;
      return json({ payment: paymentView(result.payment) });
    }),
  ),
];

export function paymentView(p) {
  const booking = p.bookingId ? db.findById('bookings', p.bookingId) : null;
  const recipient = p.recipientUserId ? db.findById('users', p.recipientUserId) : null;
  const admin = db.findById('users', p.createdByAdminId);
  return {
    id: p.id,
    bookingId: p.bookingId,
    bookingCode: booking?.code ?? null,
    recipientUserId: p.recipientUserId,
    recipientName: recipient?.fullName ?? null,
    type: p.type,
    amount: p.amount,
    createdByAdminId: p.createdByAdminId,
    createdByAdminName: admin?.fullName ?? null,
    createdAt: p.createdAt,
  };
}
