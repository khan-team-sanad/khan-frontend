import { describe, expect, it, vi } from 'vitest';
import { ERROR_CODE, normalizeError } from '../errors';
import { mapAuthResponse, mapOtpToken, mapUser } from './user';

describe('user mappers (R2)', () => {
  it('keeps only the session fields', () => {
    expect(
      mapUser({
        id: 2,
        phone: '0911111111',
        fullName: null,
        role: 'OWNER',
        createdAt: '2026-11-01T10:00:00Z',
        isBanned: false,
      }),
    ).toEqual({ id: 2, phone: '0911111111', fullName: null, role: 'OWNER' });
  });

  it('maps an auth response', () => {
    expect(
      mapAuthResponse({
        token: 't',
        user: { id: 1, phone: '0900000000', fullName: 'مدير', role: 'ADMIN' },
      }),
    ).toEqual({
      token: 't',
      user: { id: 1, phone: '0900000000', fullName: 'مدير', role: 'ADMIN' },
    });
    expect(mapOtpToken({ otpToken: 'otp_1' })).toBe('otp_1');
  });

  it('rejects an unknown role or a malformed phone as INVALID_RESPONSE', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => mapUser({ id: 1, phone: '0911111111', fullName: null, role: 'DRIVER' })).toThrow(
      expect.objectContaining({ code: ERROR_CODE.INVALID_RESPONSE }),
    );
    expect(() =>
      mapUser({ id: 1, phone: '911111111', fullName: null, role: 'CUSTOMER' }),
    ).toThrow();
  });
});

describe('retryAfterSeconds on errors (G11)', () => {
  it('reads the body field or the Retry-After header', () => {
    expect(
      normalizeError({
        response: { status: 429, data: { code: 'OTP_RATE_LIMITED', retryAfterSeconds: 42.2 } },
      }).retryAfterSeconds,
    ).toBe(43);
    expect(
      normalizeError({
        response: {
          status: 429,
          data: { code: 'OTP_RATE_LIMITED' },
          headers: { 'retry-after': '90' },
        },
      }).retryAfterSeconds,
    ).toBe(90);
    expect(
      normalizeError({ response: { status: 422, data: { code: 'OTP_INVALID' } } })
        .retryAfterSeconds,
    ).toBeNull();
  });
});
