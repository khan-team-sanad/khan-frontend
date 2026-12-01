import { authResponseSchema, otpVerifyResponseSchema, userSchema } from '@/schemas/api/auth';
import { parseResponse } from './parse';

/**
 * @typedef {{ id: string | number, phone: string, fullName: string | null, role: string }} User
 */

/** @returns {User} */
export function mapUser(data) {
  const user = parseResponse(userSchema, data, 'user');
  return { id: user.id, phone: user.phone, fullName: user.fullName, role: user.role };
}

/** @returns {{ token: string, user: User }} */
export function mapAuthResponse(data) {
  const parsed = parseResponse(authResponseSchema, data, 'authResponse');
  return { token: parsed.token, user: mapUser(parsed.user) };
}

/** @returns {string} */
export function mapOtpToken(data) {
  return parseResponse(otpVerifyResponseSchema, data, 'otpVerify').otpToken;
}
