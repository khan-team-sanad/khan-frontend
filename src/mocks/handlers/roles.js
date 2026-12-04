import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import { MOCK_ENV } from '../mockEnv';
import { authenticate } from './guard';
import { API, error, json, withMockBehaviour } from './respond';

/**
 * Technician requests and owner earnings on the BACKEND's contract («Khan API — Full»,
 * FRONTEND_BREAKING_CHANGES §2, 2026-12-03). Every success is wrapped { success, data };
 * lists are { items, total, totalPages }. Shapes follow the data model (C1–C102 §3) until
 * real responses are read. Money is summed here only because this is the mock (R3).
 */
const ok = (data, status = 200) => json({ success: true, data }, { status });
const nest = (status, message) =>
  json(
    { message, error: status === 409 ? 'Conflict' : 'Bad Request', statusCode: status },
    { status },
  );

/** C100: a request shows to technicians 30 minutes after the booking is confirmed. */
const VISIBLE_AFTER_MS = MOCK_ENV.customerCancelWindowMinutes * 60_000;

function pageOf(rows, url, defaultLimit = 10) {
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const limit = Math.max(1, Number(url.searchParams.get('limit')) || defaultLimit);
  return {
    items: rows.slice((page - 1) * limit, page * limit),
    total: rows.length,
    totalPages: Math.ceil(rows.length / limit),
  };
}

const confirmedAtOf = (b) => b.confirmedAt ?? b.createdAt;

function bookingRef(b, { withContact }) {
  const d = db.find('bookingDeliveries', (x) => x.bookingId === b.id);
  const customer = db.findById('users', b.customerId);
  return {
    id: b.id,
    code: b.code,
    status: b.status,
    rentalType: b.rentalType === 'HOUR' ? 'HOURLY' : 'DAILY',
    duration: b.duration ?? 1,
    startTime: b.startTime ?? null,
    endTime: b.endTime ?? null,
    confirmedAt: confirmedAtOf(b),
    deliveryMethod: b.deliveryMethod,
    returnMethod: b.returnMethod,
    bookingItems: db
      .filter('bookingItems', (bi) => bi.bookingId === b.id)
      .map((bi) => {
        const t = db.findById('tools', bi.toolId);
        return { id: bi.id, tool: { id: t.id, name: t.name } };
      }),
    // G7: the address and the customer's contact only after acceptance.
    ...(withContact
      ? {
          delivery: d
            ? { addressText: d.addressText, latitude: d.latitude, longitude: d.longitude }
            : null,
          customer: customer
            ? { id: customer.id, phone: customer.phone, fullName: customer.fullName }
            : null,
        }
      : {}),
  };
}

function assignmentView(t, { withContact = true } = {}) {
  const b = db.findById('bookings', t.bookingId);
  return {
    id: t.id,
    status: t.status,
    technicianFee: t.technicianFee,
    commissionRateAtBooking: t.commissionRateAtBooking ?? null,
    acceptedAt: t.acceptedAt ?? null,
    completedAt: t.completedAt ?? null,
    paidAt: t.paidAt ?? null,
    createdAt: t.createdAt,
    bookingId: b.id,
    booking: bookingRef(b, { withContact }),
  };
}

const isOpenNow = (t) => {
  const b = db.findById('bookings', t.bookingId);
  return (
    t.status === 'OPEN' &&
    ['CONFIRMED', 'ACTIVE'].includes(b.status) &&
    Date.parse(confirmedAtOf(b)) + VISIBLE_AFTER_MS <= mockClock.nowMs()
  );
};

/** Atomic accept (C1): only while still OPEN; never one's own booking (C68). */
export function acceptRequest(technician, requestId) {
  return db.transaction(() => {
    const t = db.findById('technicianAssignments', requestId);
    if (!t) return { error: nest(404, 'لم نجد هذا الطلب.') };
    const b = db.findById('bookings', t.bookingId);
    if (b.customerId === technician.id) {
      return { error: nest(400, 'لا يمكنك قبول طلب لحجزك.') };
    }
    if (!isOpenNow(t)) return { error: nest(409, 'أخذ فني آخر هذا الطلب.') };
    return {
      visit: db.update('technicianAssignments', t.id, {
        status: 'ACCEPTED',
        technicianId: technician.id,
        acceptedAt: mockClock.iso(),
      }),
    };
  });
}

function ownAssignment(request, params) {
  const auth = authenticate(request, ['TECHNICIAN']);
  if (auth.response) return auth;
  const t = db.findById('technicianAssignments', params.id);
  if (!t || t.technicianId !== auth.user.id) {
    return { response: error(404, 'NOT_FOUND', 'لم نجد هذه الزيارة.') };
  }
  return { user: auth.user, visit: t };
}

function earningView(e) {
  const item = db.findById('bookingItems', e.bookingItemId);
  const booking = item ? db.findById('bookings', item.bookingId) : null;
  const tool = item ? db.findById('tools', item.toolId) : null;
  const unit = item?.toolUnitId ? db.findById('toolUnits', item.toolUnitId) : null;
  const owner = db.findById('users', e.ownerId);
  return {
    id: e.id,
    amount: e.amount,
    status: e.status,
    createdAt: e.createdAt,
    paidAt: e.paidAt ?? null,
    ownerId: e.ownerId,
    owner: owner ? { id: owner.id, fullName: owner.fullName, phone: owner.phone } : null,
    booking: booking ? { id: booking.id, code: booking.code } : null,
    bookingItem: item
      ? {
          id: item.id,
          tool: tool ? { id: tool.id, name: tool.name } : null,
          toolUnit: unit ? { code: unit.code } : null,
        }
      : null,
  };
}

const sum = (rows, f) => rows.reduce((a, r) => a + f(r), 0);
const byNewest = (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt);
const technicianShare = (t) =>
  Math.round((t.technicianFee * (t.commissionRateAtBooking ?? 0)) / 100);

/** The signed-in user's payouts (Payment rows of one type), newest first. */
function payoutsHandler(path, role, type) {
  return http.get(
    `${API}${path}`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, [role]);
      if (auth.response) return auth.response;
      const rows = db
        .filter('payments', (p) => p.type === type && p.recipientUserId === auth.user.id)
        .sort(byNewest)
        .map((p) => ({ id: p.id, type: p.type, amount: p.amount, createdAt: p.createdAt }));
      return ok(pageOf(rows, new URL(request.url), 20));
    }),
  );
}

export const roleHandlers = [
  payoutsHandler('/technician-requests/my/payouts', 'TECHNICIAN', 'TECHNICIAN_PAYOUT'),
  payoutsHandler('/owner-earnings/my/payouts', 'OWNER', 'OWNER_PAYOUT'),
  http.get(
    `${API}/technician-requests/open`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, ['TECHNICIAN']);
      if (auth.response) return auth.response;
      const rows = db
        .filter('technicianAssignments', isOpenNow)
        .sort(byNewest)
        .map((t) => assignmentView(t, { withContact: false }));
      return ok(pageOf(rows, new URL(request.url)));
    }),
  ),

  http.patch(
    `${API}/technician-requests/:id/accept`,
    withMockBehaviour(({ request, params }) => {
      const auth = authenticate(request, ['TECHNICIAN']);
      if (auth.response) return auth.response;
      const result = acceptRequest(auth.user, params.id);
      return result.error ?? ok(assignmentView(result.visit));
    }),
  ),

  http.patch(
    `${API}/technician-requests/:id/complete`,
    withMockBehaviour(({ request, params }) => {
      const found = ownAssignment(request, params);
      if (found.response) return found.response;
      const t = found.visit;
      const b = db.findById('bookings', t.bookingId);
      if (t.status !== 'ACCEPTED' || !['ACTIVE', 'RETURNED'].includes(b.status)) {
        return nest(400, 'لا يُسجَّل التنفيذ قبل تسليم الأدوات للزبون.');
      }
      const done = db.update('technicianAssignments', t.id, {
        status: 'COMPLETED',
        completedAt: mockClock.iso(),
      });
      return ok(assignmentView(done));
    }),
  ),

  http.get(
    `${API}/technician-requests/my/summary`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, ['TECHNICIAN']);
      if (auth.response) return auth.response;
      const mine = db.filter('technicianAssignments', (t) => t.technicianId === auth.user.id);
      const done = mine.filter((t) => t.status === 'COMPLETED');
      return ok({
        acceptedCount: mine.filter((t) => t.status === 'ACCEPTED').length,
        completedCount: done.length,
        pendingTotal: sum(
          done.filter((t) => !t.paidAt),
          technicianShare,
        ),
        paidTotal: sum(
          done.filter((t) => t.paidAt),
          technicianShare,
        ),
      });
    }),
  ),

  http.get(
    `${API}/technician-requests/my`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, ['TECHNICIAN']);
      if (auth.response) return auth.response;
      const url = new URL(request.url);
      const status = url.searchParams.get('status');
      const rows = db
        .filter('technicianAssignments', (t) => t.technicianId === auth.user.id)
        .filter((t) => !status || t.status === status)
        .sort(byNewest)
        .map((t) => assignmentView(t));
      return ok(pageOf(rows, url));
    }),
  ),

  http.get(
    `${API}/technician-requests/my/:id`,
    withMockBehaviour(({ request, params }) => {
      const found = ownAssignment(request, params);
      return found.response ?? ok(assignmentView(found.visit));
    }),
  ),

  http.get(
    `${API}/owner-earnings/my/summary`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, ['OWNER']);
      if (auth.response) return auth.response;
      const mine = db.filter('ownerEarnings', (e) => e.ownerId === auth.user.id);
      return ok({
        pendingTotal: sum(
          mine.filter((e) => e.status === 'PENDING'),
          (e) => e.amount,
        ),
        paidTotal: sum(
          mine.filter((e) => e.status === 'PAID'),
          (e) => e.amount,
        ),
      });
    }),
  ),

  http.get(
    `${API}/owner-earnings/my`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, ['OWNER']);
      if (auth.response) return auth.response;
      const url = new URL(request.url);
      const status = url.searchParams.get('status');
      const rows = db
        .filter('ownerEarnings', (e) => e.ownerId === auth.user.id)
        .filter((e) => !status || e.status === status)
        .sort(byNewest)
        .map(earningView);
      return ok(pageOf(rows, url, 50));
    }),
  ),
];

export { earningView, assignmentView, technicianShare };
