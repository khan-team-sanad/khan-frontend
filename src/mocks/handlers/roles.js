import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import { MOCK_ENV } from '../mockEnv';
import { authenticate } from './guard';
import { API, error, json, paged, withMockBehaviour } from './respond';

/**
 * Technician (docs/api-contract.md §3.4; C1, C16–C18, C68, G6, G7, OQ-28) and owner
 * (§3.5; C59, C62, G8) areas.
 */
const fail = (status, code, message) => error(status, code, message);

function toolsOf(bookingId) {
  return db
    .filter('bookingItems', (bi) => bi.bookingId === bookingId)
    .map((bi) => db.findById('tools', bi.toolId))
    .filter(Boolean)
    .map((t) => ({ id: t.id, name: t.name }));
}

/** Area only, never the street (G7): the first part of the address text. */
function areaHint(bookingId) {
  const d = db.find('bookingDeliveries', (x) => x.bookingId === bookingId);
  return d ? d.addressText.split('،')[0].trim() : 'المقر';
}

/** Open request as technicians see it: no customer phone, no address (G7). */
function openRequestView(t) {
  const b = db.findById('bookings', t.bookingId);
  return {
    id: t.id,
    bookingCode: b.code,
    startTime: b.startTime,
    endTime: b.endTime,
    areaHint: areaHint(b.id),
    tools: toolsOf(b.id),
    technicianFee: t.technicianFee,
  };
}

/**
 * Visit details after acceptance (G7): address and the customer's phone. With PICKUP the
 * visit is at the HQ (OQ-36).
 */
function visitView(t) {
  const b = db.findById('bookings', t.bookingId);
  const d = db.find('bookingDeliveries', (x) => x.bookingId === b.id);
  const customer = db.findById('users', b.customerId);
  return {
    id: t.id,
    bookingCode: b.code,
    address: d?.addressText ?? MOCK_ENV.hq.addressText,
    lat: d?.latitude ?? MOCK_ENV.hq.lat,
    lng: d?.longitude ?? MOCK_ENV.hq.lng,
    startTime: b.startTime,
    tools: toolsOf(b.id),
    customerPhone: customer.phone,
    status: t.status,
    acceptedAt: t.acceptedAt ?? null,
    completedAt: t.completedAt ?? null,
  };
}

const isOpenNow = (t) => {
  const b = db.findById('bookings', t.bookingId);
  return (
    t.status === 'OPEN' && b.status === 'CONFIRMED' && mockClock.nowMs() < Date.parse(b.startTime)
  );
};

/** Atomic accept (C1): only while still OPEN and before the start (OQ-28); not one's own booking (C68). */
export function acceptRequest(technician, requestId) {
  return db.transaction(() => {
    const t = db.findById('technicianAssignments', requestId);
    if (!t) return { error: fail(404, 'NOT_FOUND', 'لم نجد هذا الطلب.') };
    const b = db.findById('bookings', t.bookingId);
    if (b.customerId === technician.id) {
      return { error: fail(422, 'OWN_BOOKING', 'لا يمكنك قبول طلب لحجزك.') };
    }
    if (t.status !== 'OPEN' || b.status !== 'CONFIRMED') {
      return { error: fail(409, 'REQUEST_ALREADY_TAKEN', 'أخذ فني آخر هذا الطلب.') };
    }
    if (mockClock.nowMs() >= Date.parse(b.startTime)) {
      return { error: fail(422, 'INVALID_STATE', 'انتهى موعد هذا الطلب.') };
    }
    return {
      visit: db.update('technicianAssignments', t.id, {
        status: 'ACCEPTED',
        technicianId: technician.id,
        acceptedAt: mockClock.iso(),
      }),
    };
  });
}

function ownVisit(request, params) {
  const auth = authenticate(request, ['TECHNICIAN']);
  if (auth.response) return auth;
  const t = db.findById('technicianAssignments', params.id);
  if (!t || t.technicianId !== auth.user.id)
    return { response: fail(404, 'NOT_FOUND', 'لم نجد هذه الزيارة.') };
  return { user: auth.user, visit: t };
}

export const roleHandlers = [
  http.get(
    `${API}/technician/requests/open`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, ['TECHNICIAN']);
      if (auth.response) return auth.response;
      const rows = db
        .filter('technicianAssignments', isOpenNow)
        .map(openRequestView)
        .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
      return json(rows);
    }),
  ),

  http.post(
    `${API}/technician/requests/:id/accept`,
    withMockBehaviour(({ request, params }) => {
      const auth = authenticate(request, ['TECHNICIAN']);
      if (auth.response) return auth.response;
      const result = acceptRequest(auth.user, params.id);
      return result.error ?? json(visitView(result.visit));
    }),
  ),

  http.get(
    `${API}/technician/visits`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, ['TECHNICIAN']);
      if (auth.response) return auth.response;
      const url = new URL(request.url);
      const past = url.searchParams.get('scope') === 'PAST';
      const rows = db
        .filter('technicianAssignments', (t) => t.technicianId === auth.user.id)
        .filter((t) => (past ? t.status !== 'ACCEPTED' : t.status === 'ACCEPTED'))
        .map((t) => {
          const b = db.findById('bookings', t.bookingId);
          return { id: t.id, bookingCode: b.code, startTime: b.startTime, status: t.status };
        })
        .sort((a, b) =>
          past
            ? Date.parse(b.startTime) - Date.parse(a.startTime)
            : Date.parse(a.startTime) - Date.parse(b.startTime),
        );
      return json(
        paged(rows, {
          page: url.searchParams.get('page'),
          pageSize: url.searchParams.get('pageSize'),
        }),
      );
    }),
  ),

  http.get(
    `${API}/technician/visits/:id`,
    withMockBehaviour(({ request, params }) => {
      const found = ownVisit(request, params);
      return found.response ?? json(visitView(found.visit));
    }),
  ),

  http.post(
    `${API}/technician/visits/:id/complete`,
    withMockBehaviour(({ request, params }) => {
      const found = ownVisit(request, params);
      if (found.response) return found.response;
      const t = found.visit;
      if (t.status !== 'ACCEPTED')
        return fail(422, 'INVALID_STATE', 'لا يمكن تنفيذ هذه الزيارة في حالتها الحالية.');
      const b = db.findById('bookings', t.bookingId);
      if (mockClock.nowMs() < Date.parse(b.startTime)) {
        return fail(422, 'INVALID_STATE', 'لا يُسجَّل التنفيذ قبل موعد الزيارة.');
      }
      return json(
        visitView(
          db.update('technicianAssignments', t.id, {
            status: 'COMPLETED',
            completedAt: mockClock.iso(),
          }),
        ),
      );
    }),
  ),

  http.get(
    `${API}/owner/units`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, ['OWNER']);
      if (auth.response) return auth.response;
      const rows = db
        .filter('toolUnits', (u) => u.ownerId === auth.user.id)
        .map((u) => ({
          unitId: u.id,
          code: u.code,
          toolName: db.findById('tools', u.toolId)?.name ?? '—',
          status: u.status,
          // Times handed over: bookings that reached ACTIVE (and later RETURNED).
          rentalsCount: db
            .filter('bookingItems', (bi) => bi.toolUnitId === u.id)
            .filter((bi) =>
              ['ACTIVE', 'RETURNED'].includes(db.findById('bookings', bi.bookingId)?.status),
            ).length,
        }));
      return json(rows);
    }),
  ),

  http.get(
    `${API}/owner/earnings`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request, ['OWNER']);
      if (auth.response) return auth.response;
      const rows = db
        .filter('ownerEarnings', (e) => e.ownerId === auth.user.id)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const items = rows.map((e) => {
        const item = db.findById('bookingItems', e.bookingItemId);
        const booking = item ? db.findById('bookings', item.bookingId) : null;
        return {
          id: e.id,
          bookingCode: booking?.code ?? '—',
          toolName: db.findById('tools', item?.toolId)?.name ?? '—',
          amount: e.amount,
          status: e.status,
          createdAt: e.createdAt,
          paidAt: e.paidAt ?? null,
        };
      });
      return json({
        pendingTotal: rows.filter((e) => e.status === 'PENDING').reduce((a, e) => a + e.amount, 0),
        items,
      });
    }),
  ),
];
