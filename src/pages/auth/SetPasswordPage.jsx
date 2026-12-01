import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { setPasswordFormSchema } from '@/schemas/forms/auth';
import { useRegister, useResetPassword } from '@/hooks/mutations/useAuthMutations';
import { ERROR_CODE } from '@/api/errors';
import { AUTH_RULES } from '@/constants/authRules';
import { OTP_PURPOSE } from '@/constants/otpPurpose';
import { paths } from '@/routes/routePaths';
import { postLoginPath } from '@/routes/landing';
import { applyServerFieldErrors } from '@/utils/forms';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { FormAlert } from '@/components/common/FormAlert';
import { OTP_FLOWS } from '@/components/auth/otpFlow';

const PASSWORD_HINT = `${AUTH_RULES.passwordMinLength} أحرف على الأقل، وفيها حرف ورقم.`;

/**
 * Step 3: set the password. Registration also takes the optional name (G2) and signs in
 * as CUSTOMER directly (acceptance 1). Recovery changes the password and goes to login (G1).
 *
 * @param {{ purpose: 'REGISTER' | 'RESET' }} props
 */
export default function SetPasswordPage({ purpose }) {
  const flow = OTP_FLOWS[purpose];
  const isRegister = purpose === OTP_PURPOSE.REGISTER;
  const navigate = useNavigate();
  const { state } = useLocation();
  const registerMutation = useRegister();
  const resetMutation = useResetPassword();
  const mutation = isRegister ? registerMutation : resetMutation;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(setPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '', fullName: '' },
  });

  if (!state?.otpToken) return <Navigate to={flow.start} replace />;

  const onError = (error) => applyServerFieldErrors(error, setError, ['password', 'fullName']);

  const onSubmit = ({ password, fullName }) => {
    if (isRegister) {
      registerMutation.mutate(
        { otpToken: state.otpToken, password, ...(fullName ? { fullName } : {}) },
        {
          // Usually GuestRoute redirects first; this keeps the destination explicit.
          onSuccess: ({ user }) =>
            navigate(postLoginPath(state.next, user.role), { replace: true }),
          onError,
        },
      );
    } else {
      resetMutation.mutate(
        { otpToken: state.otpToken, password },
        {
          onSuccess: () =>
            navigate(paths.login, {
              replace: true,
              state: { phone: state.phone, passwordReset: true },
            }),
          onError,
        },
      );
    }
  };

  const error = mutation.error;
  const restart = error?.code === ERROR_CODE.OTP_EXPIRED;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-heading">{flow.passwordTitle}</h1>
        <p className="text-ink-muted">
          للرقم{' '}
          <bdi className="font-bold ltr-nums" dir="ltr">
            {state.phone}
          </bdi>
        </p>
      </header>

      {error && !(error.fields && !restart) ? (
        <FormAlert
          action={
            restart ? (
              <Link to={flow.start} replace>
                ابدأ من جديد
              </Link>
            ) : null
          }
        >
          {error.message}
        </FormAlert>
      ) : null}

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {isRegister ? (
          <Input
            label="الاسم (اختياري)"
            autoComplete="name"
            hint="يظهر في حجوزاتك. يمكنك تركه فارغاً."
            error={errors.fullName?.message}
            {...register('fullName')}
          />
        ) : null}
        <PasswordInput
          label="كلمة السر"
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
          loading={mutation.isPending}
          loadingText="جارٍ الحفظ…"
        >
          {flow.submitLabel}
        </Button>
      </form>
    </div>
  );
}
