import { describe, expect, it } from 'vitest';
import {
  AUTH_MESSAGES,
  loginFormSchema,
  normalizePhone,
  otpFormSchema,
  phoneFormSchema,
  profileFormSchema,
  setPasswordFormSchema,
} from './auth';

const firstError = (result) => result.error?.issues[0]?.message;

describe('phone (P2.3, P10: the three forms the backend accepts)', () => {
  it.each(['0912345678', '٠٩١٢٣٤٥٦٧٨', '0912 345 678', '091-234-5678'])('accepts %s', (phone) => {
    const result = phoneFormSchema.safeParse({ phone });
    expect(result.success).toBe(true);
    expect(result.data.phone).toBe('0912345678');
  });

  it.each([
    ['+963912345678', '+963912345678'],
    ['+963 912 345 678', '+963912345678'],
    ['00963912345678', '00963912345678'],
    ['٠٠٩٦٣٩١٢٣٤٥٦٧٨', '00963912345678'],
  ])('accepts the international form %s, sent as typed', (phone, sent) => {
    const result = phoneFormSchema.safeParse({ phone });
    expect(result.success).toBe(true);
    expect(result.data.phone).toBe(sent);
  });

  it.each([
    ['', AUTH_MESSAGES.phoneRequired],
    ['912345678', AUTH_MESSAGES.phoneInvalid],
    ['0812345678', AUTH_MESSAGES.phoneInvalid],
    ['09123456789', AUTH_MESSAGES.phoneInvalid],
    ['+96391234567', AUTH_MESSAGES.phoneInvalid],
    ['+963812345678', AUTH_MESSAGES.phoneInvalid],
    ['963912345678', AUTH_MESSAGES.phoneInvalid],
  ])('rejects "%s"', (phone, message) => {
    expect(firstError(phoneFormSchema.safeParse({ phone }))).toBe(message);
  });

  it('normalises typed numbers', () => {
    expect(normalizePhone(' ٠٩١١ ١١١-١١١ ')).toBe('0911111111');
  });
});

describe('new password (OQ-03)', () => {
  const parse = (password, confirmPassword = password) =>
    setPasswordFormSchema.safeParse({ password, confirmPassword });

  it('accepts 8+ characters with a letter and a digit, in any script', () => {
    expect(parse('Khan1234').success).toBe(true);
    expect(parse('كلمةسر2026').success).toBe(true);
  });

  it.each([
    ['', AUTH_MESSAGES.passwordRequired],
    ['Kh12', AUTH_MESSAGES.passwordShort],
    ['abcdefgh', AUTH_MESSAGES.passwordWeak],
    ['12345678', AUTH_MESSAGES.passwordWeak],
  ])('rejects "%s"', (password, message) => {
    expect(firstError(parse(password))).toBe(message);
  });

  it('requires matching confirmation', () => {
    const result = parse('Khan1234', 'Khan12345');
    expect(result.error.issues[0]).toMatchObject({
      path: ['confirmPassword'],
      message: AUTH_MESSAGES.passwordMismatch,
    });
  });

  it('takes an optional trimmed name', () => {
    const result = setPasswordFormSchema.safeParse({
      password: 'Khan1234',
      confirmPassword: 'Khan1234',
      fullName: '  رنا ',
    });
    expect(result.data.fullName).toBe('رنا');
  });
});

describe('otp code', () => {
  it('accepts six digits, also Arabic-Indic', () => {
    expect(otpFormSchema.safeParse({ code: '123456' }).success).toBe(true);
    expect(otpFormSchema.safeParse({ code: '١٢٣٤٥٦' }).data.code).toBe('123456');
  });

  it.each(['12345', '1234567', '12a456', ''])('rejects "%s"', (code) => {
    expect(firstError(otpFormSchema.safeParse({ code }))).toBe(AUTH_MESSAGES.codeInvalid);
  });
});

describe('login and profile', () => {
  it('login needs a phone and any password', () => {
    expect(loginFormSchema.safeParse({ phone: '0911111111', password: 'x' }).success).toBe(true);
    expect(firstError(loginFormSchema.safeParse({ phone: '0911111111', password: '' }))).toBe(
      AUTH_MESSAGES.passwordRequired,
    );
  });

  it('profile name may be empty but not longer than 100', () => {
    expect(profileFormSchema.safeParse({ fullName: '' }).success).toBe(true);
    expect(firstError(profileFormSchema.safeParse({ fullName: 'ا'.repeat(101) }))).toBe(
      AUTH_MESSAGES.nameLong,
    );
  });
});
