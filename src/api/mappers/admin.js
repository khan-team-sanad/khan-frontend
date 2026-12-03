import {
  adminBookingListSchema,
  adminBookingSchema,
  adminDashboardSchema,
  adminTechRequestListSchema,
  handoverPreviewSchema,
  mediaSchema,
  returnPreviewSchema,
  returnResponseSchema,
  techPayoutResponseSchema,
} from '@/schemas/api/admin';
import {
  affectedBookingListSchema,
  adminEarningListSchema,
  earningsPayoutResponseSchema,
  paymentListSchema,
} from '@/schemas/api/admin';
import {
  beAdminUserListSchema,
  beAdminUserSchema,
  beCategoryListSchema,
  beCategorySchema,
  beImageListSchema,
  bePackageListSchema,
  bePackageSchema,
  beSafetyVideoSchema,
  beSettingsSchema,
  beToolListSchema,
  beToolSchema,
  beToolToggleSchema,
  beUnitListSchema,
  beUnitSchema,
} from '@/schemas/api/adminBackend';
import { mediaUrl } from '../media';
import { toLocalPhone } from './user';
import { parseResponse } from './parse';
import { bookingSchema } from '@/schemas/api/booking';

/** Admin mappers (R2). Amounts pass through untouched (R3). */

/**
 * The admin operations still run on our first contract (dated bookings) until the backend
 * publishes /admin/bookings: this keeps the booking shape they were built on. The customer
 * side moved to the backend's shape (mappers/booking.js).
 */
function mapLegacyBooking(data) {
  const b = parseResponse(bookingSchema, data, 'booking');
  return {
    ...b,
    status: b.status === 'CANCELLED' && b.cancelReason === 'NO_SHOW' ? 'NO_SHOW' : b.status,
    delivery: b.delivery ?? null,
    technicianRequest: b.technicianRequest ?? null,
    cancellableUntil: b.cancellableUntil ?? null,
    cancelReason: b.cancelReason ?? null,
    cancelledAt: b.cancelledAt ?? null,
    items: b.items.map((i) => ({
      ...i,
      fromPackageId: i.fromPackageId ?? null,
      handoverAt: i.handoverAt ?? null,
      actualReturnTime: i.actualReturnTime ?? null,
      damageLevel: i.damageLevel ?? null,
      lateFee: i.lateFee ?? null,
      depositRefund: i.depositRefund ?? null,
    })),
  };
}

function withPageCount(list) {
  const itemCount = list.total;
  return { ...list, pageCount: Math.max(1, Math.ceil(itemCount / list.pageSize)) };
}

const normaliseStatus = (status, cancelReason) =>
  status === 'CANCELLED' && cancelReason === 'NO_SHOW' ? 'NO_SHOW' : status;

export function mapAdminDashboard(data) {
  return parseResponse(adminDashboardSchema, data, 'adminDashboard');
}

export function mapAdminBookingList(data) {
  return withPageCount(parseResponse(adminBookingListSchema, data, 'adminBookingList'));
}

/** Admin booking: the customer booking shape (shared mapper) plus customer and inspection data. */
export function mapAdminBooking(data) {
  const parsed = parseResponse(adminBookingSchema, data, 'adminBooking');
  const base = mapLegacyBooking(data);
  return {
    ...base,
    status: normaliseStatus(parsed.status, parsed.cancelReason),
    customer: parsed.customer,
    items: parsed.items.map((item, i) => ({
      ...base.items[i],
      unitId: item.unitId ?? null,
      unitCode: item.unitCode ?? null,
      handoverImageUrl: item.handoverImageUrl ?? null,
      handoverNotes: item.handoverNotes ?? null,
      returnImageUrl: item.returnImageUrl ?? null,
      returnNotes: item.returnNotes ?? null,
    })),
  };
}

export function mapHandoverPreview(data) {
  const p = parseResponse(handoverPreviewSchema, data, 'handoverPreview');
  return {
    ...p,
    items: p.items.map((i) => ({ ...i, unitOptions: i.unitOptions ?? null })),
  };
}

export function mapReturnPreview(data) {
  return parseResponse(returnPreviewSchema, data, 'returnPreview');
}

export function mapReturnResponse(data) {
  const r = parseResponse(returnResponseSchema, data, 'returnResponse');
  return { booking: mapAdminBooking(data.booking), affectedBookings: r.affectedBookings ?? [] };
}

export function mapAdminTechRequests(data) {
  return withPageCount(parseResponse(adminTechRequestListSchema, data, 'adminTechRequests'));
}

export function mapTechPayout(data) {
  return parseResponse(techPayoutResponseSchema, data, 'techPayout').payment;
}

export function mapMedia(data) {
  return parseResponse(mediaSchema, data, 'media');
}

// ── Management (P7) on the backend's contract (khan-api collection, P10) ─────────────────
// Each mapper turns the backend's shape into the shape the screens already use, so a
// later change in the backend touches this section only.

const person = (p) => {
  if (!p) return null;
  const joined = [p.firstName, p.lastName].filter((s) => s && String(s).trim()).join(' ');
  return p.fullName?.trim() || joined || null;
};

const imageView = (img) => ({
  id: img.id,
  url: mediaUrl(img.imageUrl),
  isPrimary: Boolean(img.isPrimary),
});

/** @returns {{ id, toolId, code, status, ownerId, ownerName, ownerCommissionRate, createdAt }} */
function unitView(u, toolId) {
  return {
    id: u.id,
    toolId: u.toolId ?? u.tool?.id ?? toolId ?? null,
    toolName: u.tool?.name ?? null,
    code: u.code,
    status: u.status,
    ownerId: u.ownerId ?? u.owner?.id ?? null,
    ownerName: person(u.owner),
    ownerCommissionRate: u.ownerCommissionRate ?? null,
    createdAt: u.createdAt ?? null,
  };
}

function toolRowView(t) {
  const primary = (t.images ?? []).find((i) => i.isPrimary) ?? t.images?.[0];
  return {
    id: t.id,
    name: t.name,
    description: t.description ?? null,
    categoryId: t.categoryId ?? t.category?.id ?? null,
    categoryName: t.category?.name ?? null,
    hourlyPrice: t.hourlyPrice,
    dailyPrice: t.dailyPrice,
    depositAmount: t.depositAmount,
    technicianFee: t.technicianFee ?? 0,
    isActive: t.isActive ?? true,
    unitCount: t._count?.units ?? (Array.isArray(t.units) ? t.units.length : null),
    imageUrl: primary ? mediaUrl(primary.imageUrl) : null,
    // Ownership is per unit on the backend; the list does not carry it.
    ownerId: null,
    createdAt: t.createdAt ?? null,
    updatedAt: t.updatedAt ?? t.createdAt ?? null,
  };
}

/** Paged list in our shape. `page` and `pageSize` are what we asked for. */
export function mapAdminToolList(data, { page = 1, pageSize = 10 } = {}) {
  const list = parseResponse(beToolListSchema, data, 'adminToolList');
  const itemCount = list.total; // a count of tools, not an amount (R3)
  return {
    items: list.items.map(toolRowView),
    total: itemCount,
    page,
    pageSize,
    pageCount: Math.max(1, list.totalPages ?? Math.ceil(itemCount / pageSize)),
  };
}

export function mapAdminTool(data) {
  const t = parseResponse(beToolSchema, data, 'adminTool');
  const units = (t.units ?? []).map((u) => unitView(u, t.id));
  return {
    ...toolRowView(t),
    safetyVideoUrl: mediaUrl(t.safetyVideoUrl),
    images: (t.images ?? [])
      .map(imageView)
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)),
    units,
    unitCount: units.length,
    ownerId: units.find((u) => u.ownerId)?.ownerId ?? null,
  };
}

export const mapToolToggle = (d) => parseResponse(beToolToggleSchema, d, 'toolToggle');
export const mapSafetyVideo = (d) => {
  const v = parseResponse(beSafetyVideoSchema, d, 'safetyVideo');
  return { id: v.id, safetyVideoUrl: mediaUrl(v.safetyVideoUrl) };
};
export const mapToolImages = (d) =>
  parseResponse(beImageListSchema, d, 'toolImages')
    .map(imageView)
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));

export const mapUnit = (d, toolId) => unitView(parseResponse(beUnitSchema, d, 'unit'), toolId);
export const mapUnits = (d) => parseResponse(beUnitListSchema, d, 'units').map((u) => unitView(u));
export const mapAffectedBookings = (d) =>
  parseResponse(affectedBookingListSchema, d, 'affectedBookings');

function packageView(p) {
  const tools = (p.packageTools ?? [])
    .map((pt) => ({
      id: pt.tool?.id ?? pt.toolId,
      name: pt.tool?.name ?? null,
      isActive: pt.tool?.isActive ?? true,
      quantity: pt.quantity ?? 1,
    }))
    .filter((t) => t.id !== undefined && t.id !== null);
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? null,
    imageUrl: mediaUrl(p.imageUrl),
    hourlyPrice: p.hourlyPrice,
    dailyPrice: p.dailyPrice,
    isActive: p.isActive ?? true,
    tools,
    toolIds: tools.map((t) => t.id),
  };
}
export const mapAdminPackages = (d) =>
  parseResponse(bePackageListSchema, d, 'adminPackages').map(packageView);
export const mapAdminPackage = (d) =>
  packageView(parseResponse(bePackageSchema, d, 'adminPackage'));

function categoryView(c) {
  return {
    id: c.id,
    name: c.name,
    description: c.description ?? null,
    toolCount: c._count?.tools ?? c.toolCount ?? null,
  };
}
export const mapAdminCategories = (d) =>
  parseResponse(beCategoryListSchema, d, 'adminCategories').map(categoryView);
export const mapAdminCategory = (d) =>
  categoryView(parseResponse(beCategorySchema, d, 'adminCategory'));

function userView(u) {
  return {
    id: u.id,
    phone: toLocalPhone(u.phone),
    fullName: person(u),
    firstName: u.firstName ?? null,
    lastName: u.lastName ?? null,
    role: String(u.role).toUpperCase(),
    isBanned: u.isBanned ?? String(u.status ?? '').toUpperCase() === 'BANNED',
    // OQ-05: the backend does not send it yet.
    noShowCount: u.noShowCount ?? null,
    createdAt: u.createdAt ?? null,
  };
}
/** All users (the backend list is not paged); the service filters and pages them. */
export const mapAdminUserList = (d) =>
  parseResponse(beAdminUserListSchema, d, 'adminUsers').map(userView);
export const mapAdminUser = (d) => userView(parseResponse(beAdminUserSchema, d, 'adminUser'));

export const mapEarnings = (d) =>
  withPageCount(parseResponse(adminEarningListSchema, d, 'adminEarnings'));
export const mapEarningsPayout = (d) =>
  parseResponse(earningsPayoutResponseSchema, d, 'earningsPayout');
export const mapPayments = (d) => withPageCount(parseResponse(paymentListSchema, d, 'payments'));

/**
 * Backend setting keys ↔ the fields of the settings form (OQ-42). Each field lists its key
 * names, newest first: the technician key was renamed to TECHNICIAN_COMMISSION_PERCENT in
 * the «Khan API — Full» collection (2026-12-03). Whichever the server sends is used.
 */
export const SETTING_KEYS = Object.freeze({
  protectionFeePercent: ['PROTECTION_FEE_PERCENT'],
  technicianCommissionRate: ['TECHNICIAN_COMMISSION_PERCENT', 'TECHNICIAN_COMMISSION_RATE'],
  pricePerKm: ['PRICE_PER_KM'],
  minimumDeliveryFee: ['MINIMUM_DELIVERY_FEE'],
});

export function mapSettings(data) {
  const parsed = parseResponse(beSettingsSchema, data, 'settings');
  const rows = Array.isArray(parsed)
    ? parsed
    : Object.entries(parsed).map(([key, v]) =>
        v && typeof v === 'object' ? { ...v, key: v.key ?? key } : { key, value: v },
      );
  const byKey = Object.fromEntries(rows.map((r) => [String(r.key).toUpperCase(), r]));
  const value = (key) => {
    const v = byKey[key]?.value;
    return v === undefined || v === null || v === '' ? null : Number(v);
  };
  const times = rows
    .map((r) => r.updatedAt)
    .filter(Boolean)
    .sort();
  /** field → the key name present on the server (for PATCH), or the newest name. */
  const keys = Object.fromEntries(
    Object.entries(SETTING_KEYS).map(([field, names]) => [
      field,
      names.find((n) => byKey[n]) ?? names[0],
    ]),
  );
  return {
    ...Object.fromEntries(Object.entries(keys).map(([field, key]) => [field, value(key)])),
    keys,
    updatedAt: times.at(-1) ?? null,
  };
}
