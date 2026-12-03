/**
 * Values the real backend keeps in its env file (requirements §2.9). TEST VALUES ONLY.
 * The UI never reads these directly (R13); handlers expose what the contract allows
 * through GET /config/public.
 */
export const MOCK_ENV = Object.freeze({
  bufferHours: 2, // C34
  returnGraceMinutes: 15, // C31
  customerCancelWindowMinutes: 30, // CANCEL_WINDOW_MINUTES (khan-api Full; C39 said 15)
  cartHoldMinutes: 5, // CART_HOLD_MINUTES (khan-api Full, 3.2)
  hq: Object.freeze({
    lat: 33.5102,
    lng: 36.2913,
    addressText: 'دمشق، المزة، شارع تجريبي (موقع اختبار)',
  }), // C44
  consultPhone: '0988000111', // OQ-08 (test number)
  maxAdvanceDays: 60, // OQ-18
  minLeadMinutes: 60, // OQ-18
  maxDuration: Object.freeze({ HOUR: 23, DAY: 30 }), // OQ-27
  otp: Object.freeze({
    length: 6,
    ttlMinutes: 5,
    maxAttempts: 5,
    resendSeconds: 60,
    maxPerHour: 5,
    /** The mock "SMS": every code is this value, so testers can type it. */
    fixedCode: '123456',
  }), // OQ-03
  latencyMs: Object.freeze({ min: 150, max: 600 }), // §7.12
});

export const MOCK_PASSWORD = 'Khan1234';
