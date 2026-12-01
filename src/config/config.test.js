import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';
import { shouldRetry } from './queryClient';
import { appConfig } from './appConfig';

const valid = {
  VITE_API_BASE_URL: '/api/v1/',
  VITE_USE_MOCKS: 'true',
  VITE_MAP_TILES_URL: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  DEV: true,
};

describe('parseEnv (P1.5)', () => {
  it('parses a valid environment', () => {
    expect(parseEnv(valid)).toEqual({
      apiBaseUrl: '/api/v1',
      useMocks: true,
      mockDomains: null,
      mapTilesUrl: valid.VITE_MAP_TILES_URL,
      isDev: true,
    });
    expect(
      parseEnv({
        ...valid,
        VITE_USE_MOCKS: 'false',
        VITE_API_BASE_URL: 'https://api.khan.example/api/v1',
      }),
    ).toMatchObject({ useMocks: false, apiBaseUrl: 'https://api.khan.example/api/v1' });
  });

  it('reads VITE_MOCK_DOMAINS as a list, empty meaning all domains (P10.3)', () => {
    expect(parseEnv({ ...valid, VITE_MOCK_DOMAINS: '' }).mockDomains).toBeNull();
    expect(parseEnv({ ...valid, VITE_MOCK_DOMAINS: ' bookings , admin,' }).mockDomains).toEqual([
      'bookings',
      'admin',
    ]);
  });

  it.each([
    [{ VITE_MOCK_DOMAINS: 'admin;owner' }, /VITE_MOCK_DOMAINS/],
    [{ VITE_API_BASE_URL: undefined }, /VITE_API_BASE_URL/],
    [{ VITE_API_BASE_URL: 'api/v1' }, /VITE_API_BASE_URL/],
    [{ VITE_USE_MOCKS: 'yes' }, /VITE_USE_MOCKS/],
    [{ VITE_MAP_TILES_URL: 'https://tiles.example/tile.png' }, /VITE_MAP_TILES_URL/],
  ])('rejects %o', (patch, message) => {
    expect(() => parseEnv({ ...valid, ...patch })).toThrow(message);
  });
});

describe('query retry policy', () => {
  it('does not retry client errors, retries transient ones at most twice', () => {
    expect(shouldRetry(0, { status: 422 })).toBe(false);
    expect(shouldRetry(0, { status: 401 })).toBe(false);
    expect(shouldRetry(0, { status: 0 })).toBe(true);
    expect(shouldRetry(1, { status: 503 })).toBe(true);
    expect(shouldRetry(2, { status: 503 })).toBe(false);
  });
});

describe('appConfig', () => {
  it('uses Damascus time and western digits', () => {
    expect(appConfig.timeZone).toBe('Asia/Damascus');
    expect(appConfig.locale).toContain('nu-latn');
  });

  it('does not duplicate backend env values (R13)', () => {
    const keys = JSON.stringify(appConfig).toLowerCase();
    for (const forbidden of ['buffer', 'grace', 'cancelwindow', 'hq', 'latitude']) {
      expect(keys).not.toContain(forbidden);
    }
  });
});
