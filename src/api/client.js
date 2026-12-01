import axios from 'axios';
import { env } from '@/config/env';
import { authSession } from '@/store/authStore';
import { ApiError, ERROR_CODE, normalizeError } from './errors';
import { serverClock } from './serverClock';

/**
 * The single HTTP client (§5.1, §5.2). Responsibilities:
 * - base URL and bearer token;
 * - server clock sampling (OQ-15);
 * - normalising every failure into ApiError;
 * - session handling for 401 and USER_BANNED.
 *
 * Navigation and toasts are injected by the app (setSessionHandlers) so this
 * module does not depend on React or the router.
 */

/** Requests where a 401 means "wrong credentials", not "session expired". */
const AUTH_ENDPOINT_PREFIX = '/auth/';

const handlers = {
  /** @type {(info: { reason: 'expired' | 'banned' }) => void} */
  onSessionEnded: () => {},
};

/** @param {Partial<typeof handlers>} next */
export function setSessionHandlers(next) {
  Object.assign(handlers, next);
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 20_000,
  headers: { Accept: 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = authSession.token();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function sampleServerTime(response) {
  if (!response) return;
  const headers = response.headers ?? {};
  const fromHeader =
    typeof headers.get === 'function' ? headers.get('x-server-time') : headers['x-server-time'];
  const fromBody =
    response.data && typeof response.data === 'object' ? response.data.serverTime : undefined;
  const fromDate = typeof headers.get === 'function' ? headers.get('date') : headers.date;
  serverClock.sample(fromHeader || fromBody || fromDate);
}

function isAuthRequest(config) {
  const url = config?.url ?? '';
  return url.startsWith(AUTH_ENDPOINT_PREFIX);
}

apiClient.interceptors.response.use(
  (response) => {
    sampleServerTime(response);
    return response;
  },
  (error) => {
    sampleServerTime(error?.response);
    const apiError = normalizeError(error);
    const hadSession = Boolean(authSession.token());

    if (apiError.code === ERROR_CODE.USER_BANNED) {
      if (hadSession) {
        authSession.logout();
        handlers.onSessionEnded({ reason: 'banned' });
      }
    } else if (apiError.status === 401 && !isAuthRequest(error?.config) && hadSession) {
      authSession.logout();
      handlers.onSessionEnded({ reason: 'expired' });
    }

    return Promise.reject(apiError);
  },
);

/**
 * Thin helpers returning response bodies. Services call these and hand the body to a mapper (R2).
 */
export const http = {
  get: (url, config) => apiClient.get(url, config).then((r) => r.data),
  post: (url, body, config) => apiClient.post(url, body, config).then((r) => r.data),
  put: (url, body, config) => apiClient.put(url, body, config).then((r) => r.data),
  patch: (url, body, config) => apiClient.patch(url, body, config).then((r) => r.data),
  delete: (url, config) => apiClient.delete(url, config).then((r) => r.data),
};

export { ApiError };
