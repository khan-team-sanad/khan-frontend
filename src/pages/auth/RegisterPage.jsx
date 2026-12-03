import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerFormSchema } from '@/schemas/forms/auth';
import { useRegister } from '@/hooks/mutations/useAuthMutations';
import { ERROR_CODE } from '@/api/errors';
import { AUTH_RULES } from '@/constants/authRules';
import { paths } from '@/routes/routePaths';
import { applyServerFieldErrors } from '@/utils/forms';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { FormAlert } from '@/components/common/FormAlert';
import { waitText } from '@/components/auth/otpFlow';

const PASSWORD_HINT = `${AUTH_RULES.passwordMinLength} أحرف على الأقل، وفيها حرف ورقم.`;
const FIELDS = ['firstName', 'lastName', 'phone', 'password'];

/**
 * Registration, step 1 of 2 (OQ-38, the backend's order): name, phone and password, then
 * the backend texts a code to the phone. Step 2 is OtpVerifyPage.
 */
export default function RegisterPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next');
  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { firstName: '', lastName: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = ({ firstName, lastName, phone, password }) =>
    registerMutation.mutate(
      { firstName, lastName, phone, password },
      {
        onSuccess: () => navigate(paths.registerVerify, { state: { phone, next } }),
        onError: (error) => applyServerFieldErrors(error, setError, FIELDS),
      },
    );

  const error = registerMutation.error;
  // The backend may send no code (OQ-43): a 409 on register still means "already registered".
  const alreadyRegistered =
    error?.code === ERROR_CODE.PHONE_ALREADY_REGISTERED || error?.status === 409;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-heading">إنشاء حساب</h1>
        <p className="text-ink-muted">بعد الإرسال نرسل كود تحقق برسالة نصية إلى رقمك.</p>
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
          {error.code === ERROR_CODE.OTP_RATE_LIMITED && waitText(error.retryAfterSeconds)
            ? ` حاول بعد ${waitText(error.retryAfterSeconds)}.`
            : null}
        </FormAlert>
      ) : null}

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="الاسم الأول"
            autoComplete="given-name"
            required
            error={errors.firstName?.message}
            {...register('firstName')}
          />
          <Input
            label="اسم العائلة"
            autoComplete="family-name"
            required
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </div>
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
          loading={registerMutation.isPending}
          loadingText="جارٍ الإرسال…"
        >
          إنشاء الحساب
        </Button>
      </form>

      <p className="text-center text-ink-muted">
        لديك حساب؟ <Link to={paths.login}>تسجيل الدخول</Link>
      </p>
    </div>
  );
}
