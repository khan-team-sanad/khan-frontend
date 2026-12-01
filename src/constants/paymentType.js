import { defineEnum } from './defineEnum';

/**
 * Cash movement types (requirements §2.3). PROTECTION_FEE, DELIVERY_FEE and
 * COLLECTION_FEE are proposed to the backend (OQ-06); unknown types still render
 * via label() fallback.
 */
export const PAYMENT_TYPE = defineEnum({
  RENT: 'إيجار',
  DEPOSIT: 'وديعة',
  DEPOSIT_REFUND: 'استرداد وديعة',
  LATE_FEE: 'غرامة تأخير',
  TECHNICIAN_FEE: 'أجر فني',
  TECHNICIAN_PAYOUT: 'صرف للفني',
  OWNER_PAYOUT: 'صرف للمالك',
  PROTECTION_FEE: 'رسم حماية',
  DELIVERY_FEE: 'رسم توصيل',
  COLLECTION_FEE: 'رسم استلام',
});
