import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogOut } from 'lucide-react';
import { profileFormSchema } from '@/schemas/forms/auth';
import { useMe } from '@/hooks/queries/useMe';
import { useLogout, useUpdateProfile } from '@/hooks/mutations/useAuthMutations';
import { ROLES } from '@/constants/roles';
import { paths } from '@/routes/routePaths';
import { applyServerFieldErrors } from '@/utils/forms';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormAlert } from '@/components/common/FormAlert';
import { AccountShell } from '@/components/account/AccountShell';

/** P2.7, G2: the name is optional; the phone is read-only. */
export default function ProfilePage() {
  const navigate = useNavigate();
  const me = useMe();
  const update = useUpdateProfile();
  const logout = useLogout();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(profileFormSchema), defaultValues: { fullName: '' } });

  useEffect(() => {
    if (me.data) reset({ fullName: me.data.fullName ?? '' });
  }, [me.data, reset]);

  const onSubmit = ({ fullName }) => {
    update.reset();
    update.mutate(
      { fullName: fullName || null },
      { onError: (error) => applyServerFieldErrors(error, setError, ['fullName']) },
    );
  };

  return (
    <AccountShell
      title="الملف الشخصي"
      actions={
        <Button
          variant="quiet"
          size="sm"
          startIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
          onClick={() => {
            logout();
            navigate(paths.home, { replace: true });
          }}
        >
          تسجيل الخروج
        </Button>
      }
    >
      <div className="mx-auto max-w-lg space-y-6">
        {me.isPending ? (
          <Card>
            <div role="status" aria-busy="true" className="space-y-4">
              <span className="sr-only">جارٍ تحميل الملف الشخصي…</span>
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-32" />
            </div>
          </Card>
        ) : me.isError ? (
          <ErrorState error={me.error} onRetry={() => me.refetch()} retrying={me.isFetching} />
        ) : (
          <Card>
            <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {update.isSuccess && !isDirty ? (
                <FormAlert tone="success">حُفظ الاسم.</FormAlert>
              ) : null}
              {update.isError && !update.error.fields ? (
                <FormAlert>{update.error.message}</FormAlert>
              ) : null}
              <Input
                label="رقم الموبايل"
                dir="ltr"
                value={me.data.phone}
                readOnly
                hint="لا يمكن تغيير الرقم، فهو اسم الدخول إلى حسابك."
              />
              <Input
                label="الاسم (اختياري)"
                autoComplete="name"
                error={errors.fullName?.message}
                {...register('fullName')}
              />
              <p className="text-caption font-normal text-ink-muted">
                نوع الحساب: {ROLES.label(me.data.role)}
              </p>
              <Button
                type="submit"
                loading={update.isPending}
                loadingText="جارٍ الحفظ…"
                disabled={!isDirty}
              >
                حفظ
              </Button>
            </form>
          </Card>
        )}
      </div>
    </AccountShell>
  );
}
