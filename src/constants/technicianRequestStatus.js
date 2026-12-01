import { defineEnum } from './defineEnum';

/**
 * Technician request states (C1, C17, C18, C42).
 * UNFULFILLED is computed by the server, never stored (C17).
 */
export const TECHNICIAN_REQUEST_STATUS = defineEnum({
  OPEN: 'مفتوح',
  ACCEPTED: 'مقبول',
  COMPLETED: 'منفّذ',
  CANCELLED: 'ملغى',
  UNFULFILLED: 'لم يُنفّذ',
});
