import {
  openRequestListSchema,
  ownerEarningsSchema,
  ownerUnitListSchema,
  visitDetailsSchema,
  visitListSchema,
} from '@/schemas/api/roles';
import { parseResponse } from './parse';

/** Technician and owner mappers (R2). The open request schema is strict (G7). */

export const mapOpenRequests = (d) => parseResponse(openRequestListSchema, d, 'openRequests');

export const mapVisit = (d) => {
  const v = parseResponse(visitDetailsSchema, d, 'visit');
  return { ...v, acceptedAt: v.acceptedAt ?? null, completedAt: v.completedAt ?? null };
};

export const mapVisits = (d) => {
  const list = parseResponse(visitListSchema, d, 'visits');
  const itemCount = list.total;
  return { ...list, pageCount: Math.max(1, Math.ceil(itemCount / list.pageSize)) };
};

export const mapOwnerUnits = (d) => parseResponse(ownerUnitListSchema, d, 'ownerUnits');

export const mapOwnerEarnings = (d) => {
  const e = parseResponse(ownerEarningsSchema, d, 'ownerEarnings');
  return {
    pendingTotal: e.pendingTotal,
    items: e.items.map((i) => ({ ...i, paidAt: i.paidAt ?? null })),
  };
};
