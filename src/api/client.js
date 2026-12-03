import axios from 'axios';
import { env } from '@/config/env';
import { authSession } from '@/store/authStore';
import { ApiError, ERROR_CODE, normalizeError } from './errors';
import { serverClock } from './serverClock';
import { endpoints } from './endpoints';
import { mapAuthTokens } from './mappers/user';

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

/**
 * One refresh at a time (OQ-39): requests that fail together wait for the same promise.
 * Uses a bare axios call so a failing refresh never re-enters these interceptors.
 * @returns {Promise<string | null>} the new access token, or null when it cannot be renewed
 */
let refreshing = null;
function refreshAccessToken() {
  const refreshToken = authSession.refreshToken();
  if (!refreshToken) return Promise.resolve(null);
  refreshing ??= axios
    .post(
      `${env.apiBaseUrl}${endpoints.auth.refresh}`,
      { token: refreshToken },
      { timeout: 20_000 },
    )
    .then((response) => {
      const tokens = mapAuthTokens(unwrapEnvelope(response.data));
      authSession.setTokens({ token: tokens.token, refreshToken: tokens.refreshToken });
      return tokens.token;
    })
    .catch(() => null)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

apiClient.interceptors.response.use(
  (response) => {
    sampleServerTime(response);
    return response;
  },
  async (error) => {
    sampleServerTime(error?.response);
    const config = error?.config;
    if (
      error?.response?.status === 401 &&
      config &&
      !config._retried &&
      !isAuthRequest(config) &&
      authSession.token() &&
      authSession.refreshToken()
    ) {
      const token = await refreshAccessToken();
      if (token) {
        config._retried = true;
        config.headers = config.headers ?? {};
        config.headers.Authorization = `Bearer ${token}`;
        return apiClient(config);
      }
    }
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
 * The backend wraps every success as { success: true, data } (khan-api collection). The
 * envelope is removed here, once, so mappers see the entity itself.
 */
export function unwrapEnvelope(body) {
  return body && typeof body === 'object' && body.success === true && 'data' in body
    ? body.data
    : body;
}

/**
 * Thin helpers returning response bodies. Services call these and hand the body to a mapper (R2).
 */
const body = (r) => unwrapEnvelope(r.data);
export const http = {
  get: (url, config) => apiClient.get(url, config).then(body),
  post: (url, payload, config) => apiClient.post(url, payload, config).then(body),
  put: (url, payload, config) => apiClient.put(url, payload, config).then(body),
  patch: (url, payload, config) => apiClient.patch(url, payload, config).then(body),
  delete: (url, config) => apiClient.delete(url, config).then(body),
};

export { ApiError };
