import { OTP_PURPOSE } from '@/constants/otpPurpose';
import { AUTH_RULES } from '@/constants/authRules';
import { serverClock } from '@/api/serverClock';
import { paths } from '@/routes/routePaths';
import { formatDuration } from '@/utils/formatDuration';

/**
 * The two OTP flows share their three screens (P2.4, P2.6, G1). Flow state (phone, otpToken)
 * travels in router state, never in storage: a reload restarts the flow.
 */
export const OTP_FLOWS = Object.freeze({
  [OTP_PURPOSE.REGISTER]: {
    purpose: OTP_PURPOSE.REGISTER,
    title: 'إنشاء حساب',
    phoneIntro: 'أدخل رقم موبايلك، وسنرسل إليه كود تحقق برسالة نصية.',
    passwordTitle: 'اختر كلمة السر',
    submitLabel: 'إنشاء الحساب',
    start: paths.register,
    verify: paths.registerVerify,
    password: paths.registerPassword,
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
