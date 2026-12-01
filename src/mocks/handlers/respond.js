import { HttpResponse, delay } from 'msw';
import { devState, mockClock } from '../devState';
import { MOCK_ENV } from '../mockEnv';

/** Base for every mocked endpoint, matching env.apiBaseUrl in development. */
export const API = '/api/v1';

/** Headers every mock response carries: the mock server clock (OQ-15). */
function headers(extra) {
  return { 'X-Server-Time': mockClock.iso(), ...extra };
}

export function json(body, { status = 200, headers: extra } = {}) {
  return HttpResponse.json(body, { status, headers: headers(extra) });
}

export function noContent() {
  return new HttpResponse(null, { status: 204, headers: headers() });
}

/** Error body per §6.1: { code, message, fields? }. */
export function error(status, code, message, fields) {
  return HttpResponse.json(fields ? { code, message, fields } : { code, message }, {
    status,
    headers: headers(),
  });
}

/** Paged list per §6.1. */
export function paged(items, { page = 1, pageSize = 12 } = {}) {
  const p = Math.max(1, Number(page) || 1);
  const size = Math.max(1, Number(pageSize) || 12);
  return {
    items: items.slice((p - 1) * size, p * size),
    page: p,
    pageSize: size,
    total: items.length,
  };
}

/**
 * Wraps a resolver with random latency (150–600 ms) and the simulated network failure
 * from the dev panel (§7.12).
 */
export function withMockBehaviour(resolver) {
  return async (info) => {
    const { latency, networkFailure } = devState.get();
    if (latency) {
      const { min, max } = MOCK_ENV.latencyMs;
      await delay(min + Math.floor(Math.random() * (max - min)));
    }
    if (networkFailure) return HttpResponse.error();
    return resolver(info);
  };
}
