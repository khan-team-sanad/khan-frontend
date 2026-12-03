import { defineEnum } from './defineEnum';

/**
 * A tool's status RIGHT NOW, computed by the server and shown on catalog cards and the
 * tool page (OQ-37, PM decision 2026-12-01). It does not replace the booking check:
 * availability for the customer's chosen slot is still checked at checkout (C9, C34).
 * - AVAILABLE: a unit can be handed over now.
 * - RENTED: every bookable unit is taken now; `availableAt` (optional) is when one frees up.
 * - UNAVAILABLE: no bookable unit (all in MAINTENANCE or LOST, C38).
 */
export const TOOL_AVAILABILITY = defineEnum({
  AVAILABLE: 'متاحة الآن',
  RENTED: 'مؤجَّرة',
  UNAVAILABLE: 'غير متاحة',
});
