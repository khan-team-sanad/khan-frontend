import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { otpFormSchema } from '@/schemas/forms/auth';
import { useRequestOtp, useVerifyOtp } from '@/hooks/mutations/useAuthMutations';
import { ERROR_CODE } from '@/api/errors';
import { AUTH_RULES } from '@/constants/authRules';
import { OTP_PURPOSE } from '@/constants/otpPurpose';
import { paths } from '@/routes/routePaths';
import { postLoginPath } from '@/routes/landing';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormAlert } from '@/components/common/FormAlert';
import { ResendCode } from '@/components/auth/ResendCode';
import { OTP_FLOWS, resendAvailableAt, waitText } from '@/components/auth/otpFlow';

/** Codes after which the user must ask for a new code rather than retype. */
const NEEDS_NEW_CODE = [ERROR_CODE.OTP_EXPIRED, ERROR_CODE.OTP_ATTEMPTS_EXCEEDED];

/**
 * The SMS code (P2.4, G11, OQ-38). Registration: the backend checks it and activates the
 * account. Recovery: the code goes on to the new-password step, where the backend checks it.
 * Every OTP error has its own message (acceptance 3).
 * @param {{ purpose: 'REGISTER' | 'RESET' }} props
 */
export default function OtpVerifyPage({ purpose }) {
  const flow = OTP_FLOWS[purpose];
  const navigate = useNavigate();
  const { state } = useLocation();
  const phone = state?.phone;
  const verify = useVerifyOtp();
  const resend = useRequestOtp();
  const [resendAt, setResendAt] = useState(state?.resendAt ?? null);
  const [resent, setResent] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(otpFormSchema), defaultValues: { code: '' } });

  if (!phone) return <Navigate to={flow.start} replace />;

  const onSubmit = ({ code }) =>
    verify.mutate(
      { phone, code, purpose },
      {
        onSuccess: (result) => {
          if (purpose === OTP_PURPOSE.RESET) {
            navigate(flow.password, {
              replace: true,
              state: { phone, otpToken: result.otpToken, next: state?.next },
            });
          } else if (result.session) {
            // Usually GuestRoute leaves first; this keeps the destination explicit.
            navigate(postLoginPath(state?.next, result.session.user.role), { replace: true });
          } else {
            navigate(paths.login, { replace: true, state: { phone, accountVerified: true } });
          }
        },
        onError: () => reset({ code: '' }, { keepErrors: true }),
      },
    );

  const onResend = () => {
    setResent(false);
    resend.mutate(
      { phone, purpose },
      {
        onSuccess: () => {
          verify.reset();
          setResent(true);
          setResendAt(resendAvailableAt());
        },
        onError: (error) => {
          if (error.retryAfterSeconds) setResendAt(resendAvailableAt(error.retryAfterSeconds));
        },
      },
    );
  };

  const verifyError = verify.error;
  const resendError = resend.error;
  const mustResend = verifyError && NEEDS_NEW_CODE.includes(verifyError.code);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-heading">أدخل كود التحقق</h1>
        <p className="text-ink-muted">
          أرسلنا كوداً من {AUTH_RULES.otpLength} أرقام إلى{' '}
          <bdi className="font-bold ltr-nums" dir="ltr">
            {phone}
          </bdi>
          .{' '}
          <Link to={flow.start} replace>
            تغيير الرقم
          </Link>
        </p>
      </header>

      {verifyError ? (
        <FormAlert title={mustResend ? 'اطلب كوداً جديداً' : undefined}>
          {verifyError.message}
        </FormAlert>
      ) : null}
      {resendError ? (
        <FormAlert>
          {resendError.message}
          {waitText(resendError.retryAfterSeconds)
            ? ` حاول بعد ${waitText(resendError.retryAfterSeconds)}.`
            : null}
        </FormAlert>
      ) : null}
      {resent && !verifyError ? <FormAlert tone="success">أرسلنا كوداً جديداً.</FormAlert> : null}

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="كود التحقق"
          inputMode="numeric"
          dir="ltr"
          autoComplete="one-time-code"
          maxLength={AUTH_RULES.otpLength}
          required
          inputClassName="text-center text-heading tracking-[0.5em]"
          error={errors.code?.message}
          disabled={mustResend}
          {...register('code')}
        />
        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={verify.isPending}
          loadingText="جارٍ التحقق…"
          disabled={mustResend}
        >
          تأكيد
        </Button>
      </form>

      <div className="text-center">
        {flow.canResend ? (
          <ResendCode availableAt={resendAt} onResend={onResend} sending={resend.isPending} />
        ) : (
          <p className="text-caption font-normal text-ink-muted">
            لم يصلك الكود؟{' '}
            <Link to={flow.start} replace>
              عُد وأعد إرسال بياناتك
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
