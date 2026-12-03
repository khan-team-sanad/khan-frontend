import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordFormSchema } from '@/schemas/forms/auth';
import { useResetPassword } from '@/hooks/mutations/useAuthMutations';
import { AUTH_RULES } from '@/constants/authRules';
import { OTP_PURPOSE } from '@/constants/otpPurpose';
import { paths } from '@/routes/routePaths';
import { applyServerFieldErrors } from '@/utils/forms';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { FormAlert } from '@/components/common/FormAlert';
import { OTP_FLOWS } from '@/components/auth/otpFlow';

const PASSWORD_HINT = `${AUTH_RULES.passwordMinLength} أحرف على الأقل، وفيها حرف ورقم.`;
const flow = OTP_FLOWS[OTP_PURPOSE.RESET];

/**
 * Password recovery, last step (G1): the new password. The backend checks the code typed on
 * the previous screen together with it (OQ-38), so a wrong or expired code shows here, with a
 * way back to retype it. Registration no longer has a password step (it comes first).
 */
export default function SetPasswordPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const reset = useResetPassword();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  if (!state?.otpToken || !state?.phone) return <Navigate to={flow.start} replace />;

  const onSubmit = ({ password }) =>
    reset.mutate(
      { phone: state.phone, otpToken: state.otpToken, password },
      {
        onSuccess: () =>
          navigate(paths.login, {
            replace: true,
            state: { phone: state.phone, passwordReset: true },
          }),
        onError: (error) => applyServerFieldErrors(error, setError, ['password']),
      },
    );

  const error = reset.error;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-heading">كلمة سر جديدة</h1>
        <p className="text-ink-muted">
          للرقم{' '}
          <bdi className="font-bold ltr-nums" dir="ltr">
            {state.phone}
          </bdi>
        </p>
      </header>

      {error && !error.fields ? (
        <FormAlert
          action={
            <Link to={flow.verify} replace state={{ phone: state.phone, next: state.next }}>
              أعد إدخال الكود
            </Link>
          }
        >
          {error.message}
        </FormAlert>
      ) : null}

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <PasswordInput
          label="كلمة السر الجديدة"
          autoComplete="new-password"
          required
          hint={PASSWORD_HINT}
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordInput
          label="تأكيد كلمة السر"
          autoComplete="new-password"
          required
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={reset.isPending}
          loadingText="جارٍ الحفظ…"
        >
          حفظ كلمة السر
        </Button>
      </form>
    </div>
  );
}
