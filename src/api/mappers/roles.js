import {
  beAssignmentSchema,
  beListOf,
  beOwnerEarningSchema,
  bePayoutSchema,
  beSummarySchema,
} from '@/schemas/api/rolesBackend';
import { fromBackendRentalType } from './cart';
import { parseResponse } from './parse';

/**
 * Technician and owner mappers on the backend contract (khan-api Full, 2026-12-03; R2).
 * Amounts pass through untouched (R3). Open requests never carry the customer's phone or
 * address to the screen (G7), whatever the server sends.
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

const fullName = (u) =>
  u ? (u.fullName ?? ([u.firstName, u.lastName].filter(Boolean).join(' ') || null)) : null;

/** Each tool once (C87: the fee is per tool, not per copy). */
function toolsOf(a) {
  const raw = a.tools?.length ? a.tools : (a.booking?.bookingItems ?? []).map((i) => i.tool);
  const seen = new Map();
  for (const t of raw) {
    if (!t?.name) continue;
    const key = String(t.id ?? t.name);
    if (!seen.has(key)) seen.set(key, { id: t.id ?? key, name: t.name });
  }
  return [...seen.values()];
}

function bookingFacts(a) {
  const b = a.booking ?? {};
  return {
    bookingId: b.id ?? a.bookingId ?? null,
    bookingCode: b.code ?? '',
    bookingStatus: b.status ?? null,
    rentalType: b.rentalType ? fromBackendRentalType(b.rentalType) : null,
    duration: b.duration ?? null,
    // No start time before handover (OQ-47): the confirmation time stands in for ordering.
    startTime: b.startTime ?? null,
    confirmedAt: b.confirmedAt ?? a.createdAt ?? null,
    deliveryMethod: b.deliveryMethod ?? null,
  };
}

/** An open request as technicians see it: no phone, no address (G7). */
function openRequestView(a) {
  return {
    id: a.id,
    status: a.status ?? 'OPEN',
    ...bookingFacts(a),
    areaHint: null,
    tools: toolsOf(a),
    technicianFee: a.technicianFee ?? null,
  };
}

/** An accepted or completed job, with the customer's contact (after acceptance only). */
function visitView(a) {
  const d = a.booking?.delivery ?? null;
  return {
    id: a.id,
    ...bookingFacts(a),
    status: a.status ?? null,
    address: d?.addressText ?? null,
    lat: d?.latitude ?? null,
    lng: d?.longitude ?? null,
    customerName: fullName(a.booking?.customer),
    customerPhone: a.booking?.customer?.phone ?? null,
    tools: toolsOf(a),
    technicianFee: a.technicianFee ?? null,
    technicianShare: a.technicianShare ?? null,
    acceptedAt: a.acceptedAt ?? null,
    completedAt: a.completedAt ?? null,
    paidAt: a.paidAt ?? null,
  };
}

const assignmentList = beListOf(beAssignmentSchema);

export function mapOpenRequests(data) {
  return listItems(parseResponse(assignmentList, data, 'openRequests')).map(openRequestView);
}

export function mapVisit(data) {
  return visitView(parseResponse(beAssignmentSchema, data, 'visit'));
}

export function mapVisits(data, opts) {
  const list = parseResponse(assignmentList, data, 'visits');
  return { items: listItems(list).map(visitView), ...paged(list, opts) };
}

/** The first number found under any of these names (summaries are read leniently). */
function pick(obj, names) {
  for (const n of names) {
    if (typeof obj?.[n] === 'number') return obj[n];
  }
  return null;
}

/** Live BE nests totals as `{ pending: { amount, count }, paid: { amount, count } }`. */
function nestedAmount(obj, key) {
  const box = obj?.[key];
  return typeof box?.amount === 'number' ? box.amount : null;
}

function earningView(e) {
  const item = e.bookingItem ?? {};
  return {
    id: e.id,
    bookingCode: e.booking?.code ?? item.booking?.code ?? '',
    toolName: item.tool?.name ?? '',
    unitCode: item.toolUnit?.code ?? null,
    ownerId: e.ownerId ?? e.owner?.id ?? null,
    ownerName: fullName(e.owner),
    ownerPhone: e.owner?.phone ?? null,
    amount: e.amount,
    status: e.status,
    createdAt: e.createdAt ?? null,
    paidAt: e.paidAt ?? null,
  };
}

const earningList = beListOf(beOwnerEarningSchema);

export function mapEarningList(data, opts) {
  const list = parseResponse(earningList, data, 'ownerEarnings');
  return { items: listItems(list).map(earningView), ...paged(list, opts) };
}

/** GET /owner-earnings/my/summary. */
export function mapOwnerSummary(data) {
  const s = parseResponse(beSummarySchema, data ?? {}, 'ownerSummary');
  return {
    pendingTotal:
      pick(s, ['pendingTotal', 'unpaidTotal', 'pendingAmount', 'balance', 'due']) ??
      nestedAmount(s, 'pending'),
    paidTotal: pick(s, ['paidTotal', 'paidAmount', 'totalPaid']) ?? nestedAmount(s, 'paid'),
  };
}

/** GET /technician-requests/my/summary: the technician's totals and counts, as the server sums them. */
export function mapTechnicianSummary(data) {
  const s = parseResponse(beSummarySchema, data ?? {}, 'technicianSummary');
  return {
    pendingTotal:
      pick(s, ['pendingTotal', 'unpaidTotal', 'pendingAmount', 'balance', 'due']) ??
      nestedAmount(s, 'pending'),
    paidTotal: pick(s, ['paidTotal', 'paidAmount', 'totalPaid']) ?? nestedAmount(s, 'paid'),
    acceptedCount: pick(s, ['acceptedCount', 'upcomingCount', 'accepted']),
    completedCount: pick(s, ['completedCount', 'completedJobs', 'completed', 'doneCount']),
  };
}

const payoutList = beListOf(bePayoutSchema);

/** …/my/payouts: the cash the admin handed over (TECHNICIAN_PAYOUT or OWNER_PAYOUT rows). */
export function mapPayoutList(data, opts) {
  const list = parseResponse(payoutList, data, 'payouts');
  return {
    items: listItems(list).map((p) => ({
      id: p.id,
      amount: p.amount,
      createdAt: p.createdAt ?? p.paidAt ?? null,
      notes: p.notes ?? null,
    })),
    ...paged(list, opts),
  };
}
