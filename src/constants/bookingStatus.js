import { defineEnum } from './defineEnum';

/**
 * Booking states (§1.2, C20, C41). No PENDING/REJECTED (C20).
 * NO_SHOW is a booking state in the UI (OQ-05); the booking mapper normalises
 * CANCELLED + cancelReason NO_SHOW to it.
 */
export const BOOKING_STATUS = defineEnum({
  CONFIRMED: 'مؤكَّد',
  ACTIVE: 'جارٍ',
  RETURNED: 'مُعاد',
  CANCELLED: 'ملغى',
  NO_SHOW: 'لم يحضر',
});

/** Admin actions on a booking. There is no extend (C37), approve or reject (C20). */
export const BOOKING_ACTION = Object.freeze({
  SET_DRIVER: 'SET_DRIVER',
  HANDOVER: 'HANDOVER',
  RETURN: 'RETURN',
  CANCEL: 'CANCEL',
  NO_SHOW: 'NO_SHOW',
});

/** Allowed admin actions per state (§1.2, C41, C45, OQ-30). Single source for BookingActionsPanel. */
export const ALLOWED_ADMIN_ACTIONS = Object.freeze({
  CONFIRMED: Object.freeze([
    BOOKING_ACTION.SET_DRIVER,
    BOOKING_ACTION.HANDOVER,
    BOOKING_ACTION.CANCEL,
    BOOKING_ACTION.NO_SHOW,
  ]),
  ACTIVE: Object.freeze([BOOKING_ACTION.SET_DRIVER, BOOKING_ACTION.RETURN]),
  RETURNED: Object.freeze([]),
  CANCELLED: Object.freeze([]),
  NO_SHOW: Object.freeze([]),
});

/** @returns {readonly string[]} */
export function allowedAdminActions(status) {
  return ALLOWED_ADMIN_ACTIONS[status] ?? [];
}

/** States that lock tools (C9). */
export const LOCKING_STATUSES = Object.freeze([BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.ACTIVE]);

/** "Current" vs "past" tabs in My bookings (P5.1). */
export const CURRENT_STATUSES = LOCKING_STATUSES;
export const PAST_STATUSES = Object.freeze([
  BOOKING_STATUS.RETURNED,
  BOOKING_STATUS.CANCELLED,
  BOOKING_STATUS.NO_SHOW,
]);

export const BOOKING_SCOPE = Object.freeze({ CURRENT: 'CURRENT', PAST: 'PAST' });
