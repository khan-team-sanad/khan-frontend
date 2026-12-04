import {
  categoryListSchema,
  packageListSchema,
  packageSchema,
  toolDetailsSchema,
  toolListSchema,
} from '@/schemas/api/catalog';
import { mediaUrl } from '@/api/media';
import { TOOL_AVAILABILITY } from '@/constants/toolAvailability';
import { parseResponse } from './parse';

/**
 * Catalog mappers (R2): the backend's shape (khan-api, P10) in, the shape the screens use out,
 * so no component changes (P10.2). Amounts pass through untouched (R3); the UI only formats them.
 *
 * @typedef {{ id: string|number, name: string, description: string|null }} Category
 * @typedef {{ status: 'AVAILABLE'|'RENTED'|'UNAVAILABLE', availableAt: string|null, bookable: boolean }} ToolAvailability
 * @typedef {{ id: string|number, name: string, categoryId: string|number|null, imageUrl: string|null, hourlyPrice: number, dailyPrice: number, depositAmount: number|null, availability: ToolAvailability|null }} ToolCard
 * @typedef {ToolCard & { description: string|null, images: { id: string|number, url: string, isPrimary: boolean }[], depositAmount: number, protectionFee: number|null, safetyVideoUrl: string|null, consultPhone: string|null }} ToolDetails
 * @typedef {{ id: string|number, name: string, description: string|null, imageUrl: string|null, hourlyPrice: number, dailyPrice: number, tools: { id: string|number, name: string, quantity: number, imageUrl: string|null }[] }} Package
 * @typedef {{ items: T[], page: number, pageSize: number, total: number, pageCount: number }} Paged
 * @template T
 */

/** @typedef {{ page?: number, pageSize?: number }} PageRequest */

/** @returns {Category[]} */
export function mapCategories(data) {
  return parseResponse(categoryListSchema, data, 'categories').map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description ?? null,
  }));
}

/** Primary image first (P3.4); the first one stands in when none is marked. */
function orderedImages(images) {
  const list = (images ?? []).map((img, index) => ({
    id: img.id,
    url: mediaUrl(img.imageUrl),
    isPrimary: img.isPrimary ?? index === 0,
  }));
  return list.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
}

/**
 * OQ-37: the server's status now, null when absent or a value we have no wording for (the
 * backend's full list is not published yet), so the UI shows no badge rather than a guess.
 * @returns {ToolAvailability|null}
 */
function availabilityOf(t) {
  const known = TOOL_AVAILABILITY.has(t.availabilityStatus) ? t.availabilityStatus : null;
  // No free copy now (all rented, or held in other customers' carts): the server would refuse
  // the add, so the tool reads «غير متاحة» even when its status word is missing or unknown.
  // The count is the server's; nothing is computed here.
  const noFreeCopy = t.availableCount === 0;
  const status =
    noFreeCopy && known !== TOOL_AVAILABILITY.RENTED ? TOOL_AVAILABILITY.UNAVAILABLE : known;
  if (!status) return null;
  return {
    status,
    availableAt: t.availableAt ?? null,
    bookable: status === TOOL_AVAILABILITY.AVAILABLE,
  };
}

/** @returns {ToolCard} */
function toToolCard(t) {
  return {
    id: t.id,
    name: t.name,
    categoryId: t.categoryId ?? t.category?.id ?? null,
    imageUrl: orderedImages(t.images)[0]?.url ?? null,
    hourlyPrice: t.hourlyPrice,
    dailyPrice: t.dailyPrice,
    depositAmount: t.depositAmount ?? null,
    availability: availabilityOf(t),
  };
}

/**
 * GET /tools answers { items, total, totalPages }; the page and its size are the request's.
 * @param {PageRequest} [request]
 * @returns {Paged<ToolCard>}
 */
export function mapToolList(data, request = {}) {
  const list = parseResponse(toolListSchema, data, 'toolList');
  return {
    items: list.items.map(toToolCard),
    page: request.page ?? 1,
    pageSize: request.pageSize ?? list.items.length,
    total: list.total,
    pageCount: Math.max(1, list.totalPages),
  };
}

/** @returns {ToolDetails} */
export function mapToolDetails(data) {
  const t = parseResponse(toolDetailsSchema, data, 'toolDetails');
  return {
    ...toToolCard(t),
    description: t.description ?? null,
    images: orderedImages(t.images),
    depositAmount: t.depositAmount,
    // OQ-46: protection is a percentage of the rent, priced in the quote; no per-tool fee.
    protectionFee: null,
    safetyVideoUrl: mediaUrl(t.safetyVideoUrl),
    consultPhone: t.consultationPhone ?? t.consultPhone ?? null,
    // Each package once, with how many copies of this tool it holds.
    packages: (t.packageTools ?? [])
      .filter((pt) => pt.package)
      .filter(
        (pt, i, all) => all.findIndex((o) => String(o.package.id) === String(pt.package.id)) === i,
      )
      .map((pt) => ({ id: pt.package.id, name: pt.package.name, quantity: pt.quantity ?? 1 })),
  };
}

/** @returns {Package} */
function toPackage(p) {
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? null,
    imageUrl: mediaUrl(p.imageUrl),
    hourlyPrice: p.hourlyPrice,
    dailyPrice: p.dailyPrice,
    tools: p.packageTools.map((pt) => ({
      id: pt.tool.id,
      name: pt.tool.name,
      quantity: pt.quantity ?? 1, // OQ-40
      // The tool's primary image, for the home page's package toolboxes (P3.2).
      imageUrl: orderedImages(pt.tool.images)[0]?.url ?? null,
    })),
  };
}

/** @returns {Package} */
export function mapPackage(data) {
  return toPackage(parseResponse(packageSchema, data, 'package'));
}

/**
 * GET /packages answers the whole list without paging; the requested page is cut here.
 * Counts and indexes, not money (R3 covers amounts only).
 * @param {PageRequest} [request]
 * @returns {Paged<Package>}
 */
export function mapPackageList(data, request = {}) {
  const all = parseResponse(packageListSchema, data, 'packageList').map(toPackage);
  const pageSize = request.pageSize ?? Math.max(1, all.length);
  const pageCount = Math.max(1, Math.ceil(all.length / pageSize));
  const page = Math.min(Math.max(1, request.page ?? 1), pageCount);
  const start = (page - 1) * pageSize;
  return {
    items: all.slice(start, start + pageSize),
    page,
    pageSize,
    total: all.length,
    pageCount,
  };
}
