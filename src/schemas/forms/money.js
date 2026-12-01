import { z } from 'zod';

/** Smallest cash denomination (C32). Amounts entered by the admin must be multiples of it. */
export const CASH_STEP = 5;

export const MONEY_MESSAGES = Object.freeze({
  required: 'أدخل المبلغ.',
  integer: 'أدخل رقماً صحيحاً دون كسور.',
  nonNegative: 'لا يمكن أن يكون المبلغ سالباً.',
  multipleOf5: 'يجب أن يكون المبلغ من مضاعفات 5.',
});

/** Validation only, no money arithmetic (R3 forbids computing amounts, not checking input). */
export function isMultipleOfCashStep(value) {
  return Number.isInteger(value) && value % CASH_STEP === 0;
}

/**
 * Returns an Arabic error message, or null when the value is a valid cash amount.
 * @param {number | null | undefined} value
 * @param {{ required?: boolean }} [options]
 */
export function validateMoney(value, { required = true } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return required ? MONEY_MESSAGES.required : null;
  }
  if (!Number.isInteger(value)) return MONEY_MESSAGES.integer;
  if (value < 0) return MONEY_MESSAGES.nonNegative;
  if (!isMultipleOfCashStep(value)) return MONEY_MESSAGES.multipleOf5;
  return null;
}

/** Zod schema for a cash amount field (C32, C66). */
export const moneySchema = z
  .number({ error: MONEY_MESSAGES.required })
  .int({ error: MONEY_MESSAGES.integer })
  .nonnegative({ error: MONEY_MESSAGES.nonNegative })
  .refine(isMultipleOfCashStep, { error: MONEY_MESSAGES.multipleOf5 });
