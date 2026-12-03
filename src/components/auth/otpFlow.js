import { OTP_PURPOSE } from '@/constants/otpPurpose';
import { AUTH_RULES } from '@/constants/authRules';
import { serverClock } from '@/api/serverClock';
import { paths } from '@/routes/routePaths';
import { formatDuration } from '@/utils/formatDuration';

/**
 * The OTP flows (P2.4, P2.6, G1), in the backend's order (OQ-38):
 * - REGISTER: RegisterPage (name, phone, password) → code. Two screens.
 * - RESET: phone → code → new password. The code is checked with the new password.
 * Flow state (phone, code) travels in router state, never in storage: a reload restarts it.
 */
export const OTP_FLOWS = Object.freeze({
  [OTP_PURPOSE.REGISTER]: {
    purpose: OTP_PURPOSE.REGISTER,
    title: 'إنشاء حساب',
    start: paths.register,
    verify: paths.registerVerify,
    /** A registration code is sent by the register call only: no resend (OQ-38). */
    canResend: false,
  },
  [OTP_PURPOSE.RESET]: {
    purpose: OTP_PURPOSE.RESET,
    title: 'استعادة كلمة السر',
    phoneIntro: 'أدخل رقم الموبايل المسجّل، وسنرسل إليه كود تحقق.',
    passwordTitle: 'كلمة سر جديدة',
    submitLabel: 'حفظ كلمة السر',
    start: paths.forgotPassword,
    verify: paths.forgotPasswordVerify,
    password: paths.forgotPasswordReset,
    canResend: true,
  },
});

/** ISO time when "resend" becomes available, on the server clock. */
export function resendAvailableAt(retryAfterSeconds) {
  const seconds = retryAfterSeconds ?? AUTH_RULES.otpResendSeconds;
  return new Date(serverClock.now() + seconds * 1000).toISOString();
}

/** Human wait text for OTP_RATE_LIMITED, e.g. "15 دقيقة", "3 دقائق". */
export function waitText(retryAfterSeconds) {
  if (!retryAfterSeconds) return null;
  return formatDuration(Math.max(1, Math.ceil(retryAfterSeconds / 60)), 'MINUTE');
}
