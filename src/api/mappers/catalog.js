import {
  categoryListSchema,
  configPublicSchema,
  packageListSchema,
  packageSchema,
  toolDetailsSchema,
  toolListSchema,
} from '@/schemas/api/catalog';
import { parseResponse } from './parse';

/**
 * Catalog mappers (R2). Amounts pass through untouched (R3); the UI only formats them.
 *
 * @typedef {{ id: string|number, name: string, description: string|null }} Category
 * @typedef {{ status: 'AVAILABLE'|'RENTED'|'UNAVAILABLE', availableAt: string|null }} ToolAvailability
 * @typedef {{ id: string|number, name: string, categoryId: string|number, imageUrl: string|null, hourlyPrice: number, dailyPrice: number, availability: ToolAvailability|null }} ToolCard
 * @typedef {ToolCard & { description: string|null, images: { id: string|number, url: string, isPrimary: boolean }[], depositAmount: number, protectionFee: number, safetyVideoUrl: string|null, consultPhone: string|null }} ToolDetails
 * @typedef {{ id: string|number, name: string, description: string|null, imageUrl: string|null, hourlyPrice: number, dailyPrice: number, tools: { id: string|number, name: string, imageUrl?: string|null }[] }} Package
 * @typedef {{ items: T[], page: number, pageSize: number, total: number, pageCount: number }} Paged
 * @template T
 */

/** Page count of a server list. Counts, not money (R3 covers amounts only). */
function withPageCount(list, mapItem) {
  const itemCount = list.total;
  return {
    items: list.items.map(mapItem),
    page: list.page,
    pageSize: list.pageSize,
    total: list.total,
    pageCount: Math.max(1, Math.ceil(itemCount / list.pageSize)),
  };
}

export function mapConfigPublic(data) {
  const c = parseResponse(configPublicSchema, data, 'configPublic');
  return {
    customerCancelWindowMinutes: c.customerCancelWindowMinutes,
    hq: c.hq,
    consultPhone: c.consultPhone ?? null,
    maxAdvanceDays: c.maxAdvanceDays ?? null,
    minLeadMinutes: c.minLeadMinutes ?? null,
    maxDuration: c.maxDuration ?? null,
  };
}

/** @returns {Category[]} */
export function mapCategories(data) {
  return parseResponse(categoryListSchema, data, 'categories');
}

/** @returns {ToolCard} */
function toToolCard(t) {
  return {
    id: t.id,
    name: t.name,
    categoryId: t.categoryId,
    imageUrl: t.primaryImageUrl,
    hourlyPrice: t.hourlyPrice,
    dailyPrice: t.dailyPrice,
    // OQ-37: null when the server sends none; the UI then shows no badge.
    availability: t.availability
      ? { status: t.availability.status, availableAt: t.availability.availableAt ?? null }
      : null,
  };
}

/** @returns {Paged<ToolCard>} */
export function mapToolList(data) {
  return withPageCount(parseResponse(toolListSchema, data, 'toolList'), toToolCard);
}

/**
 * Images are ordered primary first (P3.4), whatever order the server sends.
 * @returns {ToolDetails}
 */
export function mapToolDetails(data) {
  const t = parseResponse(toolDetailsSchema, data, 'toolDetails');
  const images = [...t.images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  return {
    ...toToolCard(t),
    description: t.description,
    images,
    depositAmount: t.depositAmount,
    protectionFee: t.protectionFee,
    safetyVideoUrl: t.safetyVideoUrl,
    consultPhone: t.consultPhone ?? null,
  };
}

/** @returns {Package} */
export function mapPackage(data) {
  return parseResponse(packageSchema, data, 'package');
}

/** @returns {Paged<Package>} */
export function mapPackageList(data) {
  return withPageCount(parseResponse(packageListSchema, data, 'packageList'), (p) => p);
}
