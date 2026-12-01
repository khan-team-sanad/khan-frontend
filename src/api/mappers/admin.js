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
  // management
  adminCategoryListSchema,
  adminCategorySchema,
  adminEarningListSchema,
  adminPackageListSchema,
  adminPackageSchema,
  adminToolListSchema,
  adminToolSchema,
  adminUserListSchema,
  adminUserSchema,
  affectedBookingListSchema,
  earningsPayoutResponseSchema,
  paymentListSchema,
  settingsSchema,
  unitListSchema,
  unitSchema,
} from '@/schemas/api/admin';
import { parseResponse } from './parse';
import { mapBooking } from './booking';

/** Admin mappers (R2). Amounts pass through untouched (R3). */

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
  const base = mapBooking(data);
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

// ── Management (P7) ─────────────────────────────────────────────────────────────────────

export const mapAdminToolList = (d) =>
  withPageCount(parseResponse(adminToolListSchema, d, 'adminToolList'));
export const mapAdminTool = (d) => {
  const t = parseResponse(adminToolSchema, d, 'adminTool');
  return { ...t, images: [...t.images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)) };
};
export const mapUnits = (d) => parseResponse(unitListSchema, d, 'units');
export const mapUnit = (d) => parseResponse(unitSchema, d, 'unit');
export const mapAffectedBookings = (d) =>
  parseResponse(affectedBookingListSchema, d, 'affectedBookings');
export const mapAdminPackages = (d) => parseResponse(adminPackageListSchema, d, 'adminPackages');
export const mapAdminPackage = (d) => parseResponse(adminPackageSchema, d, 'adminPackage');
export const mapAdminCategories = (d) =>
  parseResponse(adminCategoryListSchema, d, 'adminCategories');
export const mapAdminCategory = (d) => parseResponse(adminCategorySchema, d, 'adminCategory');
export const mapAdminUsers = (d) =>
  withPageCount(parseResponse(adminUserListSchema, d, 'adminUsers'));
export const mapAdminUser = (d) => parseResponse(adminUserSchema, d, 'adminUser');
export const mapEarnings = (d) =>
  withPageCount(parseResponse(adminEarningListSchema, d, 'adminEarnings'));
export const mapEarningsPayout = (d) =>
  parseResponse(earningsPayoutResponseSchema, d, 'earningsPayout');
export const mapPayments = (d) => withPageCount(parseResponse(paymentListSchema, d, 'payments'));
export const mapSettings = (d) => parseResponse(settingsSchema, d, 'settings');
