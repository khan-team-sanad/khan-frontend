import { defineEnum } from './defineEnum';

/** Owner earning states (C59). */
export const EARNING_STATUS = defineEnum({
  PENDING: 'مستحق',
  PAID: 'مدفوع',
});
