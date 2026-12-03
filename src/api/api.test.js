import { afterEach, describe, expect, it, vi } from 'vitest';
import { http as mswHttp, HttpResponse } from 'msw';
import { z } from 'zod';
import { server } from '../../tests/msw-server';
import { apiClient, http, setSessionHandlers } from './client';
import { ApiError, ERROR_CODE, ERROR_MESSAGES, messageFor, normalizeError } from './errors';
import { serverClock } from './serverClock';
import { parseResponse } from './mappers/parse';
import { endpoints } from './endpoints';
import { qk } from './queryKeys';
import { useAuthStore } from '@/store/authStore';

const API = '/api/v1';
const signIn = () =>
  useAuthStore.getState().setSession({
    token: 'tok-1',
    user: { id: 2, phone: '0911111111', fullName: 'سامر', role: 'CUSTOMER' },
  });

afterEach(() => setSessionHandlers({ onSessionEnded: () => {} }));

describe('normalizeError (§5.2)', () => {
  it('maps a server error body to { status, code, message, fields }', () => {
    const error = normalizeError({
      response: {
        status: 422,
        data: { code: 'VALIDATION_ERROR', message: 'Invalid', fields: { phone: ['bad'] } },
      },
    });
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
      fields: { phone: 'bad' },
    });
    // English developer message replaced by the Arabic fallback.
    expect(error.message).toBe(ERROR_MESSAGES.VALIDATION_ERROR);
  });

  it('keeps Arabic server messages', () => {
    expect(messageFor('ITEM_UNAVAILABLE', 'المثقب محجوز في هذا الموعد')).toBe(
      'المثقب محجوز في هذا الموعد',
    );
  });

  it('reads the backend NestJS error body: message array, no code (P10.1)', () => {
    // Real response of POST /auth/reset-password with an empty body (2026-12-02).
    const err = normalizeError({
      response: {
        status: 400,
        data: {
          message: [
            'رقم الهاتف يجب أن يبدأ بـ 09 أو +9639 أو 009639 ويتبعه 8 أرقام',
            'phone should not be empty',
            'كلمة المرور يجب ألا تقل عن 8 أحرف',
          ],
          error: 'Bad Request',
          statusCode: 400,
        },
      },
    });
    expect(err).toMatchObject({ status: 400, code: ERROR_CODE.VALIDATION_ERROR });
    expect(err.message).toBe(
      'رقم الهاتف يجب أن يبدأ بـ 09 أو +9639 أو 009639 ويتبعه 8 أرقام، كلمة المرور يجب ألا تقل عن 8 أحرف',
    );
    // English-only messages fall back to our Arabic text.
    expect(
      normalizeError({
        response: { status: 401, data: { message: 'Unauthorized', statusCode: 401 } },
      }).message,
    ).not.toBe('Unauthorized');
  });

  it('derives a code from the status when the body has none', () => {
    expect(normalizeError({ response: { status: 403, data: '' } }).code).toBe(ERROR_CODE.FORBIDDEN);
    expect(normalizeError({ response: { status: 503, data: {} } }).code).toBe(
      ERROR_CODE.SERVER_ERROR,
    );
  });

  it('recognises network and timeout failures', () => {
    expect(normalizeError({ isAxiosError: true, request: {}, code: 'ERR_NETWORK' })).toMatchObject({
      status: 0,
      code: ERROR_CODE.NETWORK_ERROR,
    });
    expect(normalizeError({ code: 'ECONNABORTED' }).code).toBe(ERROR_CODE.TIMEOUT);
    expect(normalizeError(new Error('boom')).code).toBe(ERROR_CODE.UNKNOWN);
  });

  it('has an Arabic fallback for every documented code (§6.3)', () => {
    for (const code of Object.values(ERROR_CODE)) {
      expect(ERROR_MESSAGES[code]).toMatch(/[؀-ۿ]/);
    }
  });
});

describe('api client', () => {
  it('sends the bearer token and samples X-Server-Time (OQ-15)', async () => {
    signIn();
    const serverNow = new Date(Date.now() + 120_000).toISOString();
    let auth = null;
    server.use(
      mswHttp.get(`${API}${endpoints.me}`, ({ request }) => {
        auth = request.headers.get('authorization');
        return HttpResponse.json({ id: 2 }, { headers: { 'X-Server-Time': serverNow } });
      }),
    );
    await expect(http.get(endpoints.me)).resolves.toEqual({ id: 2 });
    expect(auth).toBe('Bearer tok-1');
    expect(serverClock.offset()).toBeGreaterThan(110_000);
    expect(serverClock.offset()).toBeLessThan(130_000);
  });

  it('falls back to body.serverTime', async () => {
    const serverNow = new Date(Date.now() - 300_000).toISOString();
    server.use(
      mswHttp.get(`${API}/config/public`, () => HttpResponse.json({ serverTime: serverNow })),
    );
    await http.get(endpoints.configPublic);
    expect(serverClock.offset()).toBeLessThan(-290_000);
  });

  it('rejects with ApiError and keeps field errors', async () => {
    server.use(
      mswHttp.post(`${API}/bookings/confirm`, () =>
        HttpResponse.json({ code: 'LOCATION_REQUIRED', message: 'حدّد الموقع' }, { status: 422 }),
      ),
    );
    await expect(http.post(endpoints.bookings.confirm, {})).rejects.toMatchObject({
      status: 422,
      code: 'LOCATION_REQUIRED',
      message: 'حدّد الموقع',
    });
  });

  it('on 401 clears the session and notifies the app (§5.2)', async () => {
    signIn();
    const onSessionEnded = vi.fn();
    setSessionHandlers({ onSessionEnded });
    server.use(
      mswHttp.get(`${API}/bookings/my`, () =>
        HttpResponse.json({ code: 'UNAUTHORIZED' }, { status: 401 }),
      ),
    );
    await expect(http.get(endpoints.bookings.my)).rejects.toMatchObject({ status: 401 });
    expect(useAuthStore.getState().token).toBeNull();
    expect(onSessionEnded).toHaveBeenCalledWith({ reason: 'expired' });
  });

  it('does not treat a wrong password (401 on /auth/login) as an expired session', async () => {
    signIn();
    const onSessionEnded = vi.fn();
    setSessionHandlers({ onSessionEnded });
    server.use(
      mswHttp.post(`${API}/auth/login`, () =>
        HttpResponse.json({ code: 'INVALID_CREDENTIALS' }, { status: 401 }),
      ),
    );
    await expect(http.post(endpoints.auth.login, {})).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    expect(useAuthStore.getState().token).toBe('tok-1');
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it('logs out a user banned mid-session on the next request (C43)', async () => {
    signIn();
    const onSessionEnded = vi.fn();
    setSessionHandlers({ onSessionEnded });
    server.use(
      mswHttp.post(`${API}/bookings/confirm`, () =>
        HttpResponse.json({ code: 'USER_BANNED' }, { status: 403 }),
      ),
    );
    await expect(http.post(endpoints.bookings.confirm, {})).rejects.toMatchObject({
      code: 'USER_BANNED',
    });
    expect(useAuthStore.getState().token).toBeNull();
    expect(onSessionEnded).toHaveBeenCalledWith({ reason: 'banned' });
  });

  it('turns a network failure into NETWORK_ERROR', async () => {
    server.use(mswHttp.get(`${API}/categories`, () => HttpResponse.error()));
    await expect(http.get(endpoints.categories)).rejects.toMatchObject({
      code: ERROR_CODE.NETWORK_ERROR,
    });
  });

  it('uses the configured base URL', () => {
    expect(apiClient.defaults.baseURL).toBe('/api/v1');
  });
});

describe('parseResponse (R2)', () => {
  const schema = z.object({ id: z.number() });

  it('returns parsed data', () => {
    expect(parseResponse(schema, { id: 1, extra: true })).toEqual({ id: 1 });
  });

  it('throws INVALID_RESPONSE on a contract mismatch', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => parseResponse(schema, { id: 'x' }, 'tool')).toThrow(ApiError);
    try {
      parseResponse(schema, { id: 'x' }, 'tool');
    } catch (error) {
      expect(error.code).toBe(ERROR_CODE.INVALID_RESPONSE);
    }
  });
});

describe('serverClock', () => {
  it('ignores sub-second jitter and invalid samples', () => {
    const now = Date.now();
    expect(serverClock.sample(new Date(now + 5000).toISOString(), now)).toBe(true);
    expect(serverClock.sample(new Date(now + 5400).toISOString(), now)).toBe(false);
    expect(serverClock.sample('garbage', now)).toBe(false);
    expect(serverClock.offset()).toBe(5000);
  });
});

describe('endpoints and query keys', () => {
  it('builds encoded paths', () => {
    expect(endpoints.bookings.cancel(42)).toBe('/bookings/42/cancel');
    expect(endpoints.admin.handoverPreview('a b')).toBe('/admin/bookings/a%20b/handover/preview');
  });

  it('keeps the §5.4 key shapes', () => {
    expect(qk.tools({ q: 'x' })).toEqual(['tools', { q: 'x' }]);
    expect(qk.admin.booking(7)).toEqual(['admin', 'booking', 7]);
    expect(qk.techOpen).toEqual(['technician', 'open']);
  });
});
