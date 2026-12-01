/**
 * Password and OTP rules (OQ-03, provisional). Isolated here so a backend decision changes
 * one file. The server stays the judge: its errors and `retryAfterSeconds` win.
 */
export const AUTH_RULES = Object.freeze({
  passwordMinLength: 8,
  /** At least one letter and one digit. */
  passwordNeedsLetterAndDigit: true,
  otpLength: 6,
  /** Fallback wait before "resend code" when the server sends no retryAfterSeconds. */
  otpResendSeconds: 60,
  fullNameMaxLength: 100,
});

/** Syrian mobile as stored by the backend (P2.3). */
export const PHONE_REGEX = /^09\d{8}$/;
