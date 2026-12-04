import {
  beAddToCartSchema,
  beCartConflictSchema,
  beCartSchema,
} from '@/schemas/api/bookingBackend';
import { mediaUrl } from '../media';
import { parseResponse } from './parse';

/**
 * The server cart (khan-api Full, 2026-12-03) in the shape the screens use. Amounts pass
 * through untouched (R3): the summary's figures are the server's, nothing is summed here.
 *
 * @typedef {{ id: any, toolId: any, name: string, imageUrl: string | null, packageId: any, hourlyPrice: number, dailyPrice: number, deposit: number, technicianFee: number | null }} CartLine
 * @typedef {{ id: any, name: string, hourlyPrice: number | null, dailyPrice: number | null, lines: CartLine[] }} CartPackage
 * @typedef {{
 *   id: any, expiresAt: string | null, holdMessage: string | null,
 *   deliveryMethod: string | null, returnMethod: string | null,
 *   delivery: { addressText: string | null, lat: number | null, lng: number | null } | null,
 *   tools: CartLine[], packages: CartPackage[], count: number,
 *   summary: { perHour: number, perDay: number, depositTotal: number, deliveryTotal: number,
 *     protectionPercent: number | null, technicianFee: number | null,
 *     technicianAvailable: boolean, unsupportedTools: any[] },
 * }} Cart
 */

/** The backend's rental type ↔ ours (constants/rentalType). */
export const toBackendRentalType = (t) => (t === 'HOUR' ? 'HOURLY' : 'DAILY');
export const fromBackendRentalType = (t) => (t === 'HOURLY' ? 'HOUR' : 'DAY');

const firstImage = (images) => {
  const img = (images ?? []).find((i) => i.isPrimary) ?? images?.[0];
  return img ? mediaUrl(img.imageUrl) : null;
};

/** @returns {CartLine} */
function lineView(l) {
  return {
    id: l.id,
    toolId: l.tool.id,
    name: l.tool.name,
    imageUrl: firstImage(l.tool.images),
    packageId: l.packageId ?? null,
    hourlyPrice: l.hourlyPriceAtBooking,
    dailyPrice: l.dailyPriceAtBooking,
    deposit: l.depositAmountAtBooking,
    technicianFee: l.tool.technicianFee ?? null,
  };
}

function summaryView(s) {
  return {
    perHour: s.perHour,
    perDay: s.perDay,
    depositTotal: s.depositTotal,
    deliveryTotal: s.deliveryTotal,
    protectionPercent: s.protectionPercent ?? null,
    technicianFee: s.technician?.fee ?? s.technicianFee ?? null,
    technicianAvailable: Boolean(s.technician?.available ?? s.technicianAvailable ?? false),
    unsupportedTools: s.technician?.unsupportedTools ?? [],
  };
}

function cartView(c) {
  const lines = c.bookingItems.map(lineView);
  const packages = (c.bookingPackages ?? []).map((p) => {
    const id = p.packageId ?? p.package?.id ?? p.id;
    return {
      id,
      name: p.package?.name ?? p.name ?? '',
      hourlyPrice: p.hourlyPriceAtBooking ?? null,
      dailyPrice: p.dailyPriceAtBooking ?? null,
      lines: lines.filter((l) => String(l.packageId) === String(id)),
    };
  });
  const tools = lines.filter((l) => l.packageId === null);
  return {
    id: c.id,
    expiresAt: c.hold?.expiresAt ?? c.expiresAt ?? null,
    holdMessage: c.hold?.message ?? null,
    deliveryMethod: c.deliveryMethod ?? null,
    returnMethod: c.returnMethod ?? null,
    delivery: c.delivery
      ? {
          addressText: c.delivery.addressText ?? null,
          lat: c.delivery.latitude ?? null,
          lng: c.delivery.longitude ?? null,
          deliveryAmount: c.delivery.deliveryAmount ?? c.delivery.deliveryFee ?? null,
          collectionAmount: c.delivery.collectionAmount ?? c.delivery.collectionFee ?? null,
        }
      : null,
    tools,
    packages,
    count: tools.length + packages.length,
    summary: summaryView(c.summary),
  };
}

/** GET /bookings/cart: null (or an empty body) when there is no cart. @returns {Cart | null} */
export function mapCart(data) {
  if (data === null || data === undefined || data === '') return null;
  return cartView(parseResponse(beCartSchema, data, 'cart'));
}

/** POST /bookings/cart/items. @returns {{ notice: string | null, cart: Cart }} */
export function mapAddToCart(data) {
  const r = parseResponse(beAddToCartSchema, data, 'addToCart');
  const notice =
    typeof r.notice === 'string' ? r.notice : (r.notice?.message ?? (r.notice ? '' : null));
  return { notice: notice || null, cart: cartView(r.cart) };
}

/**
 * A 409 on confirm (FRONTEND_BREAKING_CHANGES 1.5): what the server changed in the cart.
 * Returns null for any other error.
 * @param {{ status?: number, details?: unknown } | null | undefined} error
 */
export function cartConflictFromError(error) {
  if (!error || error.status !== 409 || !error.details) return null;
  const parsed = beCartConflictSchema.safeParse(error.details);
  if (!parsed.success) return null;
  const c = parsed.data;
  if (!c.removedTools?.length && !c.splitPackages?.length && !c.cart) return null;
  return {
    removedTools: (c.removedTools ?? []).map((t) => ({
      toolId: t.toolId,
      name: t.name,
      unavailableCount: t.unavailableCount ?? null,
    })),
    splitPackages: (c.splitPackages ?? []).map((p) => ({ packageId: p.packageId, name: p.name })),
    cart: c.cart ? cartView(c.cart) : null,
  };
}
