import { MOCK_ENV } from '../mockEnv';

/**
 * Auth rules the backend owns (C67, G11, OQ-03), simulated for the mock server only.
 */
/** The three forms the backend accepts (P10). */
export const PHONE_PATTERN = /^(09\d{8}|\+9639\d{8}|009639\d{8})$/;

/** +9639… / 009639… → 09…, so every form finds the same account (like the backend). */
export function toLocalPhone(phone) {
  return String(phone ?? '')
    .replace(/^\+963/, '0')
    .replace(/^00963/, '0');
}

export function hashPassword(password) {
  return `mock$${password}`;
}

export function passwordMatches(user, password) {
  return user.passwordHash === hashPassword(password);
}

/** OQ-03: at least 8 characters, with at least one letter and one digit. */
export function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < 8) return 'كلمة السر 8 أحرف على الأقل.';
  if (!/\p{L}/u.test(password) || !/\d/.test(password))
    return 'يجب أن تحتوي كلمة السر حرفاً ورقماً على الأقل.';
  return null;
}

export function randomToken(prefix) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Rate limits for sending a code to one phone (G11): a cooldown between sends and a cap per hour.
 * @returns {number} seconds to wait, or 0 when sending is allowed
 */
export function otpRetryAfterSeconds(requestsForPhone, nowMs) {
  const { resendSeconds, maxPerHour } = MOCK_ENV.otp;
  const hourAgo = nowMs - 3_600_000;
  const recent = requestsForPhone
    .map((r) => Date.parse(r.createdAt))
    .filter((t) => t > hourAgo)
    .sort((a, b) => a - b);
  if (recent.length >= maxPerHour) {
    return Math.ceil((recent[recent.length - maxPerHour] + 3_600_000 - nowMs) / 1000);
  }
  const last = recent[recent.length - 1];
  if (last !== undefined && nowMs - last < resendSeconds * 1000) {
    return Math.ceil((last + resendSeconds * 1000 - nowMs) / 1000);
  }
  return 0;
}
