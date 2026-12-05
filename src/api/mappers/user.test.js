import { describe, expect, it, vi } from 'vitest';
import { ERROR_CODE, normalizeError } from '../errors';
import { hasTokens, mapAuthTokens, mapUser, toLocalPhone, userFromToken } from './user';

/** A JWT with this payload (unsigned: the mapper never verifies, the server does). */
function jwt(payload) {
  const b64 = (o) =>
    globalThis
      .btoa(String.fromCharCode(...new globalThis.TextEncoder().encode(JSON.stringify(o))))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.sig`;
}

describe('user mappers on the backend contract (R2, P10)', () => {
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
    ).toEqual({
      id: 2,
      phone: '0911111111',
      fullName: null,
      firstName: null,
      lastName: null,
      role: 'OWNER',
    });
  });

  it('joins firstName and lastName, localises +963 numbers, upper-cases the role', () => {
    expect(
      mapUser({
        data: {
          id: 7,
          phone: '+963912345678',
          firstName: 'أحمد',
          lastName: 'العلي',
          role: 'customer',
        },
      }),
    ).toEqual({
      id: 7,
      phone: '0912345678',
      fullName: 'أحمد العلي',
      firstName: 'أحمد',
      lastName: 'العلي',
      role: 'CUSTOMER',
    });
    expect(toLocalPhone('00963912345678')).toBe('0912345678');
  });

  it('maps login tokens, with or without the user and the data envelope (OQ-44)', () => {
    expect(
      mapAuthTokens({
        accessToken: 'a',
        refreshToken: 'r',
        user: { id: 1, phone: '0900000000', fullName: 'مدير', role: 'ADMIN' },
      }),
    ).toEqual({
      token: 'a',
      refreshToken: 'r',
      user: {
        id: 1,
        phone: '0900000000',
        fullName: 'مدير',
        firstName: null,
        lastName: null,
        role: 'ADMIN',
      },
    });
    expect(mapAuthTokens({ data: { accessToken: 'a', refreshToken: 'r' } })).toEqual({
      token: 'a',
      refreshToken: 'r',
      user: null,
    });
    expect(hasTokens({ message: 'ok' })).toBe(false);
    expect(hasTokens({ data: { accessToken: 'a' } })).toBe(true);
  });

  it('rejects a login response without an access token', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => mapAuthTokens({ refreshToken: 'r' })).toThrow(
      expect.objectContaining({ code: ERROR_CODE.INVALID_RESPONSE }),
    );
  });

  it('reads the user from a JWT payload as a last resort, null otherwise', () => {
    expect(
      userFromToken(
        jwt({
          sub: 5,
          phone: '+963944444444',
          role: 'technician',
          firstName: 'خالد',
          lastName: 'الفني',
        }),
      ),
    ).toEqual({
      id: 5,
      phone: '0944444444',
      fullName: 'خالد الفني',
      firstName: 'خالد',
      lastName: 'الفني',
      role: 'TECHNICIAN',
    });
    expect(userFromToken('tok_opaque')).toBeNull();
    expect(userFromToken(jwt({ sub: 5 }))).toBeNull();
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
