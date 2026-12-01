import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { mapAuthResponse, mapOtpToken, mapUser } from '@/api/mappers/user';

/** Auth and account calls (docs/api-contract.md §3.1). Every response goes through a mapper (R2). */
export const authService = {
  /** @param {{ phone: string, purpose: 'REGISTER' | 'RESET' }} body */
  requestOtp: (body) => http.post(endpoints.auth.otpRequest, body).then(() => undefined),

  /** @param {{ phone: string, code: string, purpose: 'REGISTER' | 'RESET' }} body */
  verifyOtp: (body) => http.post(endpoints.auth.otpVerify, body).then(mapOtpToken),

  /** @param {{ otpToken: string, password: string, fullName?: string }} body */
  register: (body) => http.post(endpoints.auth.register, body).then(mapAuthResponse),

  /** @param {{ phone: string, password: string }} body */
  login: (body) => http.post(endpoints.auth.login, body).then(mapAuthResponse),

  /** @param {{ otpToken: string, password: string }} body */
  resetPassword: (body) => http.post(endpoints.auth.passwordReset, body).then(() => undefined),

  getMe: () => http.get(endpoints.me).then(mapUser),

  /** @param {{ fullName: string | null }} body */
  updateMe: (body) => http.patch(endpoints.me, body).then(mapUser),

  /**
   * Revokes the token on the server (OQ-33, provisional). The token is passed explicitly
   * because the local session is cleared at the same moment.
   * @param {string} token
   */
  logout: (token) =>
    http
      .post(endpoints.auth.logout, null, { headers: { Authorization: `Bearer ${token}` } })
      .then(() => undefined),
};
