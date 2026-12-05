import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { hasTokens, mapAuthTokens, mapUser, userFromToken } from '@/api/mappers/user';
import { OTP_PURPOSE } from '@/constants/otpPurpose';

/**
 * Auth and account calls on the backend's contract (P10, contract-diff.md §2 auth):
 * - register sends the name and password FIRST; the backend then texts the code (OQ-38);
 * - verify-otp activates the account, and may or may not sign in;
 * - recovery: forgot-password texts a code; reset-password takes phone + code + new password;
 * - login returns accessToken + refreshToken (OQ-39), with or without the user (OQ-44).
 * Every response goes through a mapper (R2).
 */

const bearer = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

/** GET /users/me with a given token (the session is not stored yet at login). */
function fetchMe(token) {
  return http.get(endpoints.me, token ? bearer(token) : undefined).then(mapUser);
}

/**
 * Completes a token pair with the user: from the response, else GET /users/me, else the
 * JWT payload (OQ-44). Throws when none of them gives a user, so no half session starts.
 */
async function withUser(tokens) {
  if (tokens.user) return tokens;
  try {
    return { ...tokens, user: await fetchMe(tokens.token) };
  } catch (error) {
    const user = userFromToken(tokens.token);
    if (user) return { ...tokens, user };
    throw error;
  }
}

export const authService = {
  /** @param {{ firstName: string, lastName: string, phone: string, password: string }} body */
  register: (body) => http.post(endpoints.auth.register, body).then(() => undefined),

  /**
   * Sends a code. Only recovery has its own endpoint; a registration code is sent by
   * `register` itself, so it cannot be re-sent without the password (OQ-38).
   * @param {{ phone: string, purpose: 'REGISTER' | 'RESET' }} body
   */
  requestOtp: ({ phone, purpose }) => {
    if (purpose !== OTP_PURPOSE.RESET) {
      return Promise.reject(new Error('A registration code is sent by register()'));
    }
    return http.post(endpoints.auth.forgotPassword, { phone }).then(() => undefined);
  },

  /**
   * REGISTER: POST /auth/verify-otp. Resolves to `{ session }` when the backend signs in at
   * once, or `{ session: null }` when the user must log in.
   * RESET: the backend checks the code together with the new password, so the code is
   * passed on as `otpToken` without a call.
   * @param {{ phone: string, code: string, purpose: 'REGISTER' | 'RESET' }} body
   * @returns {Promise<{ otpToken?: string, session?: import('@/api/mappers/user').AuthTokens | null }>}
   */
  verifyOtp: async ({ phone, code, purpose }) => {
    if (purpose === OTP_PURPOSE.RESET) return { otpToken: code };
    const data = await http.post(endpoints.auth.verifyOtp, { phone, otp: code });
    return { session: hasTokens(data) ? await withUser(mapAuthTokens(data)) : null };
  },

  /** @param {{ phone: string, password: string }} body */
  login: (body) => http.post(endpoints.auth.login, body).then(mapAuthTokens).then(withUser),

  /** @param {string} refreshToken */
  refresh: (refreshToken) =>
    http.post(endpoints.auth.refresh, { token: refreshToken }).then(mapAuthTokens),

  /** @param {{ phone: string, otpToken: string, password: string }} body */
  resetPassword: ({ phone, otpToken, password }) =>
    http
      .post(endpoints.auth.resetPassword, { phone, otp: otpToken, newPassword: password })
      .then(() => undefined),

  getMe: () => fetchMe(null),

  /**
   * PATCH /users { fullName }. When the backend answers without the user, the caller keeps
   * its own copy with the new name.
   * @param {{ firstName: string, lastName: string }} body
   */
  updateMe: (body) =>
    http.patch(endpoints.meUpdate, body).then((data) => {
      try {
        return mapUser(data);
      } catch {
        return null;
      }
    }),

  /**
   * Revokes the session on the server. The token is passed explicitly because the local
   * session is cleared at the same moment.
   * @param {string} token
   */
  logout: (token) => http.post(endpoints.auth.logout, null, bearer(token)).then(() => undefined),
};
