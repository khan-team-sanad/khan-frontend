import { defineEnum } from './defineEnum';

/** Cancellation reasons (C41, C45). */
export const CANCEL_REASON = defineEnum({
  CUSTOMER_REQUEST: 'بطلب الزبون',
  TOOL_UNAVAILABLE: 'الأداة غير متاحة',
  NO_SHOW: 'عدم الحضور',
  DELIVERY_NOT_POSSIBLE: 'تعذّر التوصيل',
});

/** Reasons the admin can pick in CancelBookingDialog (P6.7). NO_SHOW has its own action. */
export const ADMIN_CANCEL_REASONS = Object.freeze([
  CANCEL_REASON.TOOL_UNAVAILABLE,
  CANCEL_REASON.DELIVERY_NOT_POSSIBLE,
  CANCEL_REASON.CUSTOMER_REQUEST,
]);
