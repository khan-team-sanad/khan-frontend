import { describe, expect, it } from 'vitest';
import { otpRetryAfterSeconds, passwordProblem } from './rules/auth';
import { MOCK_ENV } from './mockEnv';

const at = (ms) => ({ createdAt: new Date(ms).toISOString() });

describe('mock OTP rate limits (G11, OQ-03)', () => {
  const now = Date.parse('2026-11-30T10:00:00Z');

  it('allows the first send', () => {
    expect(otpRetryAfterSeconds([], now)).toBe(0);
  });

  it('enforces the resend cooldown', () => {
    expect(otpRetryAfterSeconds([at(now - 20_000)], now)).toBe(MOCK_ENV.otp.resendSeconds - 20);
    expect(otpRetryAfterSeconds([at(now - MOCK_ENV.otp.resendSeconds * 1000)], now)).toBe(0);
  });

  it('caps sends per hour and says when the oldest one expires', () => {
    const sends = Array.from({ length: MOCK_ENV.otp.maxPerHour }, (_, i) =>
      at(now - (50 - i) * 60_000),
    );
    // The oldest counted send was 50 minutes ago: 10 minutes left in its hour.
    expect(otpRetryAfterSeconds(sends, now)).toBe(10 * 60);
  });

  it('forgets sends older than an hour', () => {
    const old = Array.from({ length: 10 }, (_, i) => at(now - (61 + i) * 60_000));
    expect(otpRetryAfterSeconds(old, now)).toBe(0);
  });
});

describe('mock password rule', () => {
  it('mirrors the frontend rule', () => {
    expect(passwordProblem('Khan1234')).toBeNull();
    expect(passwordProblem('short1')).toMatch(/8 أحرف/);
    expect(passwordProblem('abcdefgh')).toMatch(/حرفاً ورقماً/);
  });
});
