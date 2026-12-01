/**
 * Money rules that belong to the backend (requirements §4). They live here, in the mock
 * server only (R3); the app never runs them.
 */

/** Smallest cash denomination (C32). */
export const CASH_STEP = 5;

/**
 * Rounds a cash amount to the nearest multiple of 5 (C32, C33): 27 → 25, 252 → 250,
 * 31.25 → 30. Exact halves (e.g. 2.5) round up.
 */
export function roundTo5(amount) {
  return Math.round(amount / CASH_STEP) * CASH_STEP;
}

export function isMultipleOf5(amount) {
  return Number.isInteger(amount) && amount % CASH_STEP === 0;
}
