import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { phoneFormSchema } from '@/schemas/forms/auth';
import { useRequestOtp } from '@/hooks/mutations/useAuthMutations';
import { ERROR_CODE } from '@/api/errors';
import { OTP_PURPOSE } from '@/constants/otpPurpose';
import { paths } from '@/routes/routePaths';
import { applyServerFieldErrors } from '@/utils/forms';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormAlert } from '@/components/common/FormAlert';
import { OTP_FLOWS, resendAvailableAt, waitText } from '@/components/auth/otpFlow';

/**
 * Step 1 of registration (P2.4) and password recovery (P2.6): the phone number.
 * @param {{ purpose: 'REGISTER' | 'RESET' }} props
 */
export default function OtpPhonePage({ purpose }) {
  const flow = OTP_FLOWS[purpose];
  const navigate = useNavigate();
  // The profile's «تغيير كلمة المرور» passes the signed-in phone.
  const location = useLocation();
  const [params] = useSearchParams();
  const next = params.get('next');
  const requestOtp = useRequestOtp();

  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(phoneFormSchema),
    defaultValues: { phone: location.state?.phone ?? '' },
  });

  const onSubmit = ({ phone }) =>
    requestOtp.mutate(
      { phone, purpose },
      {
        onSuccess: () =>
          navigate(flow.verify, { state: { phone, next, resendAt: resendAvailableAt() } }),
        onError: (error) => applyServerFieldErrors(error, setError, ['phone']),
      },
    );

  const error = requestOtp.error;
  const alreadyRegistered = error?.code === ERROR_CODE.PHONE_ALREADY_REGISTERED;
  const rateLimited = error?.code === ERROR_CODE.OTP_RATE_LIMITED;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-heading">{flow.title}</h1>
        <p className="text-ink-muted">{flow.phoneIntro}</p>
      </header>

      {error && !error.fields ? (
        <FormAlert
          action={
            alreadyRegistered ? (
              <Link to={paths.login} state={{ phone: getValues('phone') }}>
                تسجيل الدخول
              </Link>
            ) : null
          }
        >
          {error.message}
          {rateLimited && waitText(error.retryAfterSeconds)
            ? ` حاول بعد ${waitText(error.retryAfterSeconds)}.`
            : null}
        </FormAlert>
      ) : null}

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="رقم الموبايل"
          type="tel"
          inputMode="tel"
          dir="ltr"
          autoComplete="tel"
          placeholder="09XXXXXXXX"
          required
          error={errors.phone?.message}
          {...register('phone')}
        />
        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={requestOtp.isPending}
          loadingText="جارٍ الإرسال…"
        >
          إرسال الكود
        </Button>
      </form>

      <p className="text-center text-ink-muted">
        {purpose === OTP_PURPOSE.REGISTER ? 'لديك حساب؟ ' : 'تذكرت كلمة السر؟ '}
        <Link to={paths.login}>تسجيل الدخول</Link>
      </p>
    </div>
  );
}
