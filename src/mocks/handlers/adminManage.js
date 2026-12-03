import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import { roundTo5 } from '../rules/money';
import { authenticate, readJson } from './guard';
import { paymentView } from './admin';
import { API, error, json, paged, withMockBehaviour } from './respond';

/**
 * Admin operations the backend does not have yet (no bookings there), kept on the mock
 * server (P10): affected bookings of a unit (C38), owner earnings and payout (C59), and
 * the payments ledger (C21). Management moved to adminCatalog.js (the backend's contract).
 */
const fail = (status, code, message, fields) => error(status, code, message, fields);
const notFound = (what = 'العنصر') => fail(404, 'NOT_FOUND', `لم نجد ${what}.`);
const guard = (request) => authenticate(request, ['ADMIN']);
const now = () => mockClock.iso();

/** Future CONFIRMED bookings on a unit (C38). */
function affectedForUnit(unitId) {
  const nowMs = mockClock.nowMs();
  return db
    .filter('bookingItems', (bi) => bi.toolUnitId === unitId)
    .map((bi) => db.findById('bookings', bi.bookingId))
    .filter((b) => b && b.status === 'CONFIRMED' && Date.parse(b.endTime) > nowMs)
    .filter((b, i, arr) => arr.findIndex((x) => x.id === b.id) === i)
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    .map((b) => {
      const c = db.findById('users', b.customerId);
      return {
        bookingId: b.id,
        code: b.code,
        status: b.status,
        startTime: b.startTime,
        endTime: b.endTime,
        customerName: c?.fullName ?? null,
        customerPhone: c?.phone,
      };
    });
}

// ── Earnings ───────────────────────────────────────────────────────────────────────────
function earningView(e) {
  const item = db.findById('bookingItems', e.bookingItemId);
  const booking = item ? db.findById('bookings', item.bookingId) : null;
  const unit = item?.toolUnitId ? db.findById('toolUnits', item.toolUnitId) : null;
  const tool = item ? db.findById('tools', item.toolId) : null;
  const owner = db.findById('users', e.ownerId);
  return {
    id: e.id,
    ownerId: e.ownerId,
    ownerName: owner?.fullName ?? null,
    bookingCode: booking?.code ?? '—',
    toolName: tool?.name ?? '—',
    unitCode: unit?.code ?? '—',
    amount: e.amount,
    commissionRateAtBooking: e.commissionRateAtBooking,
    status: e.status,
    createdAt: e.createdAt,
    paidAt: e.paidAt ?? null,
  };
}

const pageArgs = (url) => ({
  page: url.searchParams.get('page'),
  pageSize: url.searchParams.get('pageSize'),
});

const route = (method, path, resolver) =>
  http[method](
    `${API}${path}`,
    withMockBehaviour(async (info) => {
      const auth = guard(info.request);
      if (auth.response) return auth.response;
      return resolver({ ...info, admin: auth.user });
    }),
  );

export const adminManageHandlers = [
  route('get', '/admin/units/:id/affected-bookings', ({ params }) => {
    const unit = db.findById('toolUnits', params.id);
    return unit ? json(affectedForUnit(unit.id)) : notFound('القطعة');
  }),

  // Owner earnings (C59)
  route('get', '/admin/owner-earnings', ({ request }) => {
    const url = new URL(request.url);
    const ownerId = url.searchParams.get('ownerId');
    const status = url.searchParams.get('status');
    const rows = db
      .table('ownerEarnings')
      .filter((e) => !ownerId || String(e.ownerId) === ownerId)
      .filter((e) => !status || e.status === status)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map(earningView);
    return json(paged(rows, pageArgs(url)));
  }),
  route('post', '/admin/owner-earnings/payout', async ({ request, admin }) => {
    const { earningIds } = await readJson(request);
    if (!Array.isArray(earningIds) || !earningIds.length) {
      return fail(422, 'VALIDATION_ERROR', 'اختر أرباحاً لصرفها.', { earningIds: 'مطلوب.' });
    }
    const result = db.transaction(() => {
      const rows = earningIds.map((id) => db.findById('ownerEarnings', id));
      if (rows.some((r) => !r)) return { error: notFound('بعض الأرباح') };
      if (rows.some((r) => r.status !== 'PENDING')) {
        return { error: fail(409, 'ALREADY_PAID', 'بعض هذه الأرباح صُرف من قبل.') };
      }
      if (new Set(rows.map((r) => r.ownerId)).size > 1) {
        return { error: fail(422, 'VALIDATION_ERROR', 'اختر أرباح مالك واحد في كل صرف.') };
      }
      const at = now();
      rows.forEach((r) => db.update('ownerEarnings', r.id, { status: 'PAID', paidAt: at }));
      const payment = db.insert('payments', {
        bookingId: null, // OQ-29
        recipientUserId: rows[0].ownerId,
        type: 'OWNER_PAYOUT',
        amount: roundTo5(rows.reduce((a, r) => a + r.amount, 0)),
        createdByAdminId: admin.id,
        createdAt: at,
      });
      return { paidCount: rows.length, payment };
    });
    if (result.error) return result.error;
    return json({ paidCount: result.paidCount, payment: paymentView(result.payment) });
  }),

  // Payments ledger (C21)
  route('get', '/admin/payments', ({ request }) => {
    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const fromMs = from ? Date.parse(`${from}T00:00:00+03:00`) : null;
    const toMs = to ? Date.parse(`${to}T00:00:00+03:00`) + 24 * 3_600_000 : null;
    const rows = db
      .table('payments')
      .filter((p) => !type || p.type === type)
      .filter((p) => fromMs === null || Date.parse(p.createdAt) >= fromMs)
      .filter((p) => toMs === null || Date.parse(p.createdAt) < toMs)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
      .map(paymentView);
    return json(paged(rows, pageArgs(url)));
  }),
];
