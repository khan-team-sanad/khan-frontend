import { z } from 'zod';
import { TECHNICIAN_REQUEST_STATUS } from '@/constants/technicianRequestStatus';
import { TOOL_UNIT_STATUS } from '@/constants/toolUnitStatus';
import { EARNING_STATUS } from '@/constants/earningStatus';
import { amountSchema, enumOf, idSchema, isoDateTime, pagedSchema, phoneSchema } from './common';

/** Technician (C1, C16–C18, C68, G6, G7) and owner (C59, C62, G8) areas. */

/**
 * An open request as technicians see it. By design it has NO customer phone and NO address
 * (G7): `.strict()` makes the contract test fail if the server ever sends them.
 */
export const openRequestSchema = z
  .object({
    id: idSchema,
    bookingCode: z.string().min(1),
    startTime: isoDateTime,
    endTime: isoDateTime,
    areaHint: z.string().nullish(),
    tools: z.array(z.object({ id: idSchema, name: z.string().min(1) })).min(1),
    technicianFee: amountSchema,
  })
  .strict();

export const openRequestListSchema = z.array(openRequestSchema);

export const visitSummarySchema = z.object({
  id: idSchema,
  bookingCode: z.string().min(1),
  startTime: isoDateTime,
  status: enumOf(TECHNICIAN_REQUEST_STATUS),
});

export const visitListSchema = pagedSchema(visitSummarySchema);

export const visitDetailsSchema = z.object({
  id: idSchema,
  bookingCode: z.string().min(1),
  address: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
  startTime: isoDateTime,
  tools: z.array(z.object({ id: idSchema, name: z.string().min(1) })).min(1),
  customerPhone: phoneSchema,
  status: enumOf(TECHNICIAN_REQUEST_STATUS),
  acceptedAt: isoDateTime.nullish(),
  completedAt: isoDateTime.nullish(),
});

export const ownerUnitSchema = z.object({
  unitId: idSchema,
  code: z.string().min(1),
  toolName: z.string().min(1),
  status: enumOf(TOOL_UNIT_STATUS),
  rentalsCount: z.number().int().min(0),
});

export const ownerUnitListSchema = z.array(ownerUnitSchema);

export const ownerEarningSchema = z.object({
  id: idSchema,
  bookingCode: z.string().min(1),
  toolName: z.string().min(1),
  amount: amountSchema,
  status: enumOf(EARNING_STATUS),
  createdAt: isoDateTime,
  paidAt: isoDateTime.nullish(),
});

export const ownerEarningsSchema = z.object({
  pendingTotal: amountSchema,
  items: z.array(ownerEarningSchema),
});
