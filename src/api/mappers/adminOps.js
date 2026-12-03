import {
  beAdminBookingListSchema,
  beAdminBookingSchema,
  beBalanceListSchema,
  bePaymentListSchema,
  bePaymentSummarySchema,
  beSafetyQrSchema,
} from '@/schemas/api/adminOpsBackend';
import { beAssignmentSchema, beListOf, beOwnerEarningSchema } from '@/schemas/api/rolesBackend';
import { mediaUrl } from '../media';
import { bookingView } from './booking';
import { fromBackendRentalType } from './cart';
import { parseResponse } from './parse';
import { toLocalPhone } from './user';

/**
 * Admin daily operations on the backend (khan-api Full §5, §7, §9, §10; R2). Each mapper
 * turns the backend's shape into what the screens use. Amounts pass through untouched
 * (R3): balances, payouts and the cash summary are the server's.
 */

const listItems = (list) => (Array.isArray(list) ? list : list.items);

function paged(list, { page = 1, pageSize = 10 } = {}) {
  const items = listItems(list);
  const total = Array.isArray(list) ? items.length : (list.total ?? items.length);
  const pageCount = Array.isArray(list)
    ? 1
    : (list.totalPages ?? Math.ceil(total / Math.max(1, pageSize)));
  return { page, pageSize, total, pageCount: Math.max(1, pageCount) };
}

export function personName(u) {
  if (!u) return null;
  const joined = [u.firstName, u.lastName].filter((s) => s && String(s).trim()).join(' ');
  return u.fullName?.trim() || joined || null;
}

const personView = (u) =>
  u
    ? {
        id: u.id ?? null,
        fullName: personName(u),
        phone: u.phone ? toLocalPhone(u.phone) : null,
        noShowCount: u.noShowCount ?? null,
      }
    : null;

/** HANDOVER or RETURN, read from whichever field the server uses. */
function stageOf(inspection) {
  const raw = String(inspection.type ?? inspection.kind ?? inspection.stage ?? '').toUpperCase();
  if (raw.includes('RETURN')) return 'RETURN';
  if (raw.includes('HANDOVER') || raw.includes('DELIVER')) return 'HANDOVER';
  return null;
}

/**
 * The handover and return photos and notes of a line (C69). The backend sends one
 * `inspection` row per line (live, 2026-12-03); a list form is still read if it appears.
 */
function inspectionsOf(b, item) {
  if (item.inspection) {
    const i = item.inspection;
    return {
      handover: { imageUrl: i.handoverImageUrl, notes: i.handoverNotes },
      ret: { imageUrl: i.returnImageUrl, notes: i.returnNotes },
    };
  }
  const nested = item.inspections ?? [];
  const top = (b.inspections ?? []).filter((x) => String(x.bookingItemId) === String(item.id));
  const all = [...nested, ...top];
  const find = (stage, fallbackIndex) =>
    all.find((x) => stageOf(x) === stage) ??
    (all.every((x) => !stageOf(x)) ? all[fallbackIndex] : undefined);
  return { handover: find('HANDOVER', 0), ret: find('RETURN', 1) };
}

function adminBookingView(b) {
  const base = bookingView(b);
  const items = (b.bookingItems ?? []).map((raw, i) => {
    const { handover, ret } = inspectionsOf(b, raw);
    const unitStatus = raw.toolUnit?.status ?? null;
    return {
      ...base.items[i],
      unitId: raw.toolUnit?.id ?? null,
      unitCode: raw.toolUnit?.code ?? null,
      unitStatus,
      handoverImageUrl: handover?.imageUrl ? mediaUrl(handover.imageUrl) : null,
      handoverNotes: handover?.notes ?? null,
      returnImageUrl: ret?.imageUrl ? mediaUrl(ret.imageUrl) : null,
      returnNotes: ret?.notes ?? null,
      // A line is closed once returned or declared lost (C72: one line per copy).
      lost: unitStatus === 'LOST' && !raw.actualReturnTime,
      closed: Boolean(raw.actualReturnTime || raw.damageLevel),
    };
  });
  const customer = personView(b.customer ?? b.user);
  return {
    ...base,
    items,
    customer: customer ?? { id: null, fullName: null, phone: null, noShowCount: null },
    noShowCount: b.noShowCount ?? customer?.noShowCount ?? null,
    isOverdue: b.isOverdue ?? false,
    amountDueAtHandover: b.amountDueAtHandover ?? null,
    payments: (b.payments ?? []).map(paymentView),
    technicianRequest: b.technicianAssignment
      ? {
          ...b.technicianAssignment,
          status: b.technicianAssignment.status,
          technician: personView(b.technicianAssignment.technician),
        }
      : null,
  };
}

export function mapAdminBooking(data) {
  return adminBookingView(parseResponse(beAdminBookingSchema, data, 'adminBooking'));
}

export function mapAdminBookingList(data, opts) {
  const list = parseResponse(beAdminBookingListSchema, data, 'adminBookingList');
  return { items: listItems(list).map(adminBookingView), ...paged(list, opts) };
}

/** One row of today's board, from a booking of the list. */
export function dashboardEntry(b) {
  return {
    bookingId: b.id,
    code: b.code,
    status: b.status,
    customerName: b.customer.fullName,
    customerPhone: b.customer.phone,
    confirmedAt: b.confirmedAt ?? b.createdAt,
    startTime: b.startTime,
    endTime: b.endTime,
    deliveryMethod: b.deliveryMethod,
    returnMethod: b.returnMethod,
  };
}

// ── Technician assignments (admin) ──────────────────────────────────────────────────────

function assignmentView(a) {
  const b = a.booking ?? {};
  return {
    id: a.id,
    bookingId: b.id ?? a.bookingId ?? null,
    bookingCode: b.code ?? '',
    bookingStatus: b.status ?? null,
    rentalType: b.rentalType ? fromBackendRentalType(b.rentalType) : null,
    duration: b.duration ?? null,
    startTime: b.startTime ?? null,
    confirmedAt: b.confirmedAt ?? a.createdAt ?? null,
    status: a.status,
    technician: personView(a.technician),
    technicianFee: a.technicianFee ?? null,
    commissionRateAtBooking: a.commissionRateAtBooking ?? null,
    payoutAmount: a.technicianShare ?? null,
    paidOut: Boolean(a.paidAt),
    paidAt: a.paidAt ?? null,
    acceptedAt: a.acceptedAt ?? null,
    completedAt: a.completedAt ?? null,
  };
}

const assignmentList = beListOf(beAssignmentSchema);

export function mapAdminAssignments(data, opts) {
  const list = parseResponse(assignmentList, data, 'adminAssignments');
  return { items: listItems(list).map(assignmentView), ...paged(list, opts) };
}

export function mapAdminAssignment(data) {
  return assignmentView(parseResponse(beAssignmentSchema, data, 'adminAssignment'));
}

/** First number found under any of these names (balances are read leniently). */
function pick(obj, names) {
  for (const n of names) {
    if (typeof obj?.[n] === 'number') return obj[n];
  }
  return null;
}

/** …/balances: who is owed how much (the server's totals). */
export function mapBalances(data, who) {
  const list = parseResponse(beBalanceListSchema, data ?? [], `${who}Balances`);
  return listItems(list)
    .map((r) => {
      const person = r[who] ?? r.user ?? null;
      return {
        userId: r[`${who}Id`] ?? r.userId ?? person?.id ?? null,
        fullName: personName(person),
        phone: person?.phone ? toLocalPhone(person.phone) : null,
        pendingTotal: pick(r, ['pendingTotal', 'unpaidTotal', 'balance', 'amount', 'total']),
        pendingCount: pick(r, ['pendingCount', 'count']),
      };
    })
    .filter((r) => r.userId !== null);
}

// ── Owner earnings (admin) ──────────────────────────────────────────────────────────────

function earningView(e) {
  const item = e.bookingItem ?? {};
  return {
    id: e.id,
    ownerId: e.ownerId ?? e.owner?.id ?? null,
    ownerName: personName(e.owner),
    bookingCode: e.booking?.code ?? item.booking?.code ?? '—',
    toolName: item.tool?.name ?? '—',
    unitCode: item.toolUnit?.code ?? '—',
    amount: e.amount,
    commissionRateAtBooking: e.commissionRateAtBooking ?? null,
    status: e.status,
    createdAt: e.createdAt ?? null,
    paidAt: e.paidAt ?? null,
  };
}

const earningList = beListOf(beOwnerEarningSchema);

export function mapAdminEarnings(data, opts) {
  const list = parseResponse(earningList, data, 'adminEarnings');
  return { items: listItems(list).map(earningView), ...paged(list, opts) };
}

// ── Payments ────────────────────────────────────────────────────────────────────────────

function paymentView(p) {
  const recipient = p.recipientUser ?? p.recipient ?? null;
  const admin = p.createdByAdmin ?? p.admin ?? null;
  return {
    id: p.id,
    type: p.type,
    amount: p.amount,
    createdAt: p.createdAt ?? null,
    bookingId: p.bookingId ?? p.booking?.id ?? null,
    bookingCode: p.booking?.code ?? null,
    recipientName: personName(recipient),
    createdByAdminName: personName(admin),
  };
}

export function mapPayments(data, opts) {
  const list = parseResponse(bePaymentListSchema, data, 'payments');
  return { items: listItems(list).map(paymentView), ...paged(list, opts) };
}

/** GET /payments/summary: in, out, net and per type, as the server sums them. */
export function mapPaymentSummary(data) {
  const s = parseResponse(bePaymentSummarySchema, data ?? {}, 'paymentSummary');
  const byType = Array.isArray(s.byType)
    ? s.byType
        .map((r) => ({ type: r.type, amount: pick(r, ['amount', 'total', 'sum']) }))
        .filter((r) => r.type)
    : Object.entries(s.byType ?? {}).map(([type, v]) => ({
        type,
        amount: typeof v === 'number' ? v : pick(v, ['amount', 'total', 'sum']),
      }));
  return {
    cashIn: s.cashIn ?? null,
    cashOut: s.cashOut ?? null,
    net: s.net ?? null,
    byType,
  };
}

/** GET /admin/tools/:id/safety-video-qr (C86): a ready image, no QR library needed. */
export function mapSafetyQr(data) {
  const q = parseResponse(beSafetyQrSchema, data, 'safetyQr');
  const src = q.qrCodeBase64.startsWith('data:')
    ? q.qrCodeBase64
    : `data:image/png;base64,${q.qrCodeBase64}`;
  return { safetyVideoUrl: q.safetyVideoUrl ?? null, src };
}
