import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginFormSchema } from '@/schemas/forms/auth';
import { useLogin } from '@/hooks/mutations/useAuthMutations';
import { ERROR_CODE } from '@/api/errors';
import { paths } from '@/routes/routePaths';
import { postLoginPath } from '@/routes/landing';
import { applyServerFieldErrors } from '@/utils/forms';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { FormAlert } from '@/components/common/FormAlert';

/** P2.5: phone + password, no code (acceptance 4). Honours ?next= safely. */
export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const next = params.get('next');
  const login = useLogin();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { phone: location.state?.phone ?? '', password: '' },
  });

  const onSubmit = (values) =>
    login.mutate(values, {
      onSuccess: ({ user }) => navigate(postLoginPath(next, user.role), { replace: true }),
      onError: (error) => applyServerFieldErrors(error, setError, ['phone', 'password']),
    });

  const apiError = login.error;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-heading">تسجيل الدخول</h1>
        <p className="text-ink-muted">برقم موبايلك وكلمة السر.</p>
      </header>

      {location.state?.passwordReset ? (
        <FormAlert tone="success" title="تم تغيير كلمة السر">
          سجّل الدخول بكلمة السر الجديدة.
        </FormAlert>
      ) : null}
      {location.state?.accountVerified ? (
        <FormAlert tone="success" title="تم تفعيل حسابك">
          سجّل الدخول برقمك وكلمة السر التي اخترتها.
        </FormAlert>
      ) : null}

      {apiError ? (
        <FormAlert title={apiError.code === ERROR_CODE.USER_BANNED ? 'الحساب موقوف' : undefined}>
          {apiError.message}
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
        <PasswordInput
          label="كلمة السر"
          required
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="flex justify-end">
          <Link to={paths.forgotPassword} className="text-caption">
            نسيت كلمة السر؟
          </Link>
        </div>
        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={login.isPending}
          loadingText="جارٍ الدخول…"
        >
          تسجيل الدخول
        </Button>
      </form>

      <p className="text-center text-ink-muted">
        ليس لديك حساب؟{' '}
        <Link to={next ? `${paths.register}?next=${encodeURIComponent(next)}` : paths.register}>
          إنشاء حساب
        </Link>
      </p>
    </div>
  );
}
