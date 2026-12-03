import { defineEnum } from './defineEnum';

/** Physical unit states (C5, C25, C38). No THEFT state (C26). */
export const TOOL_UNIT_STATUS = defineEnum({
  AVAILABLE: 'متاحة',
  RENTED: 'مؤجَّرة',
  MAINTENANCE: 'صيانة',
  LOST: 'مفقودة',
});
