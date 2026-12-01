import { defineEnum } from './defineEnum';

/** Physical unit states (C5, C25, C38). No THEFT state (C26). */
export const TOOL_UNIT_STATUS = defineEnum({
  AVAILABLE: 'متاحة',
  RENTED: 'مؤجَّرة',
  MAINTENANCE: 'صيانة',
  LOST: 'مفقودة',
});

/** States the admin can set by hand in UnitForm; RENTED is set by handover only (P7.2). */
export const ADMIN_SETTABLE_UNIT_STATUSES = Object.freeze([
  TOOL_UNIT_STATUS.AVAILABLE,
  TOOL_UNIT_STATUS.MAINTENANCE,
  TOOL_UNIT_STATUS.LOST,
]);
