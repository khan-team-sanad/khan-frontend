import { z } from 'zod';
import { AUTH_RULES, PHONE_REGEX } from '@/constants/authRules';
import { toWesternDigits } from '@/utils/contactLinks';

/** Form schemas for auth and profile (P2.3). Messages are user-facing Arabic. */

export const AUTH_MESSAGES = Object.freeze({
  phoneRequired: 'أدخل رقم الموبايل.',
  phoneInvalid: 'أدخل رقماً سورياً: 09XXXXXXXX أو +9639XXXXXXXX أو 009639XXXXXXXX.',
  passwordRequired: 'أدخل كلمة السر.',
  passwordShort: `كلمة السر ${AUTH_RULES.passwordMinLength} أحرف على الأقل.`,
  passwordWeak: 'يجب أن تحتوي كلمة السر حرفاً ورقماً على الأقل.',
  passwordMismatch: 'كلمتا السر غير متطابقتين.',
  codeInvalid: `أدخل الكود المكوّن من ${AUTH_RULES.otpLength} أرقام.`,
  nameLong: `الاسم ${AUTH_RULES.fullNameMaxLength} حرف على الأكثر.`,
});

/** Normalises what people type: Arabic-Indic digits, spaces, dashes. */
export function normalizePhone(value) {
  return toWesternDigits(value).replace(/[\s-]/g, '');
}

export const phoneField = z.preprocess(
  (v) => (typeof v === 'string' ? normalizePhone(v) : v),
  z
    .string()
    .min(1, { error: AUTH_MESSAGES.phoneRequired })
    .regex(PHONE_REGEX, { error: AUTH_MESSAGES.phoneInvalid }),
);

export const newPasswordField = z
  .string()
  .min(1, { error: AUTH_MESSAGES.passwordRequired })
  .min(AUTH_RULES.passwordMinLength, { error: AUTH_MESSAGES.passwordShort })
  .refine((v) => !AUTH_RULES.passwordNeedsLetterAndDigit || (/\p{L}/u.test(v) && /\d/.test(v)), {
    error: AUTH_MESSAGES.passwordWeak,
  });

export const otpCodeField = z.preprocess(
  (v) => (typeof v === 'string' ? toWesternDigits(v).replace(/\s/g, '') : v),
  z
    .string()
    .regex(new RegExp(`^\\d{${AUTH_RULES.otpLength}}$`), { error: AUTH_MESSAGES.codeInvalid }),
);

export const fullNameField = z
  .string()
  .trim()
  .max(AUTH_RULES.fullNameMaxLength, { error: AUTH_MESSAGES.nameLong });

export const phoneFormSchema = z.object({ phone: phoneField });

export const otpFormSchema = z.object({ code: otpCodeField });

export const loginFormSchema = z.object({
  phone: phoneField,
  password: z.string().min(1, { error: AUTH_MESSAGES.passwordRequired }),
});

export const setPasswordFormSchema = z
  .object({
    password: newPasswordField,
    confirmPassword: z.string(),
    fullName: fullNameField.optional(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    error: AUTH_MESSAGES.passwordMismatch,
    path: ['confirmPassword'],
  });

export const profileFormSchema = z.object({ fullName: fullNameField });

const nameRequired = (message) =>
  z
    .string()
    .trim()
    .min(1, { error: message })
    .max(AUTH_RULES.fullNameMaxLength, { error: AUTH_MESSAGES.nameLong });

/**
 * Registration (OQ-38): the backend takes first and last name, phone and password in one
 * request, before the code. Both names are required by the backend.
 */
export const registerFormSchema = z
  .object({
    firstName: nameRequired('أدخل اسمك الأول.'),
    lastName: nameRequired('أدخل اسم العائلة.'),
    phone: phoneField,
    password: newPasswordField,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    error: AUTH_MESSAGES.passwordMismatch,
    path: ['confirmPassword'],
  });

/** Password recovery, last step: the new password (the code was typed before). */
export const resetPasswordFormSchema = z
  .object({ password: newPasswordField, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    error: AUTH_MESSAGES.passwordMismatch,
    path: ['confirmPassword'],
  });
