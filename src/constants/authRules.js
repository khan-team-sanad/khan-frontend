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

/**
 * Syrian mobile in the three forms the backend accepts (P2.3, P10): 09XXXXXXXX,
 * +9639XXXXXXXX or 009639XXXXXXXX. The number is sent as typed; the backend normalises it.
 */
export const PHONE_REGEX = /^(09\d{8}|\+9639\d{8}|009639\d{8})$/;
