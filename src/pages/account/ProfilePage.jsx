import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CalendarCheck, Lock, LogOut, Pencil, Phone, UserRound } from 'lucide-react';
import { profileFormSchema } from '@/schemas/forms/auth';
import { useMe } from '@/hooks/queries/useMe';
import { useLogout, useUpdateProfile } from '@/hooks/mutations/useAuthMutations';
import { CUSTOMER_FEATURE_ROLES, ROLES } from '@/constants/roles';
import { paths } from '@/routes/routePaths';
import { ROLE_HOME } from '@/components/layout/navigation';
import { applyServerFieldErrors } from '@/utils/forms';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormAlert } from '@/components/common/FormAlert';
import { LOGO_MARK_PATHS, LOGO_MARK_VIEWBOX } from '@/components/layout/logoPaths';

const card = 'rounded-card border border-stone-line/70 bg-white shadow-soft';

/** Initials for the avatar: the first letter of the first and the last name. */
function initialsOf(user) {
  const letters = [user.firstName, user.lastName]
    .map((n) => (n ?? '').trim().charAt(0))
    .filter(Boolean)
    .join('');
  return letters || (user.fullName ?? 'خ').trim().charAt(0);
}

/** Figma «الملف الشخصي»: the dark identity card with the name, role and phone. */
function IdentityCard({ user }) {
  return (
    <section
      aria-label="بيانات الحساب"
      className="relative overflow-hidden rounded-card bg-ink px-5 py-6 text-white shadow-lift sm:px-8 sm:py-8"
    >
      <svg
        aria-hidden="true"
        viewBox={LOGO_MARK_VIEWBOX}
        fill="currentColor"
        className="pointer-events-none absolute -bottom-6 end-4 h-36 w-auto text-white/[0.06] sm:h-44"
      >
        {LOGO_MARK_PATHS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>
      <div className="relative flex items-center gap-4 sm:gap-6">
        <span
          aria-hidden="true"
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-orange bg-teal-700 text-2xl font-bold sm:h-20 sm:w-20 sm:text-[28px]"
        >
          {initialsOf(user)}
        </span>
        <div className="min-w-0 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-3 py-0.5 text-caption text-white">
            <UserRound aria-hidden="true" className="h-3.5 w-3.5" />
            {ROLES.label(user.role)}
          </span>
          <h1 dir="auto" className="truncate text-start text-heading sm:text-[28px] sm:leading-10">
            {user.fullName || 'حسابي'}
          </h1>
          <p className="flex items-center gap-2 text-caption font-normal text-white/75">
            <Phone aria-hidden="true" className="h-4 w-4 text-teal-300" />
            <bdi className="ltr-nums">{user.phone}</bdi>
          </p>
        </div>
      </div>
    </section>
  );
}

/** «الوصول السريع»: the signed-in role's own pages, one row each. */
function QuickLinks({ role }) {
  const links = [
    ...(CUSTOMER_FEATURE_ROLES.includes(role)
      ? [
          {
            to: paths.accountBookings,
            title: 'حجوزاتي',
            text: 'تتبّع حجوزاتك الحالية والسابقة.',
            icon: CalendarCheck,
          },
        ]
      : []),
    ...(ROLE_HOME[role]
      ? [{ to: ROLE_HOME[role].to, title: ROLE_HOME[role].label, text: null, icon: UserRound }]
      : []),
  ];
  if (!links.length) return null;
  return (
    <section aria-labelledby="quick-title" className="space-y-3">
      <h2 id="quick-title" className="font-bold">
        الوصول السريع
      </h2>
      <ul className="space-y-3">
        {links.map(({ to, title, text, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className={cn(
                card,
                'group flex items-center gap-4 p-4 text-ink no-underline transition hover:border-teal-300 hover:no-underline sm:px-6',
              )}
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700"
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{title}</span>
                {text ? (
                  <span className="block text-caption font-normal text-ink-muted">{text}</span>
                ) : null}
              </span>
              <ArrowLeft
                aria-hidden="true"
                className="h-5 w-5 text-ink-muted transition group-hover:-translate-x-1 group-hover:text-teal-700 motion-reduce:transform-none"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * «المعلومات الشخصية» (G2): first and last name, shown read-only until «تعديل»; the phone is
 * never editable (it is the login).
 */
function PersonalInfo({ user }) {
  const update = useUpdateProfile();
  const [editing, setEditing] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { firstName: '', lastName: '' },
  });

  useEffect(() => {
    if (!editing) reset({ firstName: user.firstName ?? '', lastName: user.lastName ?? '' });
  }, [user.firstName, user.lastName, editing, reset]);

  const onSubmit = (values) => {
    update.reset();
    update.mutate(values, {
      onSuccess: () => setEditing(false),
      onError: (error) => applyServerFieldErrors(error, setError, ['firstName', 'lastName']),
    });
  };
  const cancel = () => {
    update.reset();
    setEditing(false);
  };

  return (
    <section aria-labelledby="info-title" className={cn(card, 'p-5 sm:p-6')}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id="info-title" className="text-lg font-bold">
          المعلومات الشخصية
        </h2>
        {!editing ? (
          <Button
            variant="quiet"
            size="sm"
            startIcon={<Pencil aria-hidden="true" className="h-4 w-4" />}
            onClick={() => {
              update.reset();
              setEditing(true);
            }}
          >
            تعديل
          </Button>
        ) : null}
      </div>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {update.isSuccess && !editing ? <FormAlert tone="success">حُفظ الاسم.</FormAlert> : null}
        {update.isError && !update.error.fields ? (
          <FormAlert>{update.error.message}</FormAlert>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="الاسم الأول"
            autoComplete="given-name"
            readOnly={!editing}
            required={editing}
            inputClassName={cn(!editing && 'bg-stone')}
            error={errors.firstName?.message}
            {...register('firstName')}
          />
          <Input
            label="الاسم الأخير"
            autoComplete="family-name"
            readOnly={!editing}
            required={editing}
            inputClassName={cn(!editing && 'bg-stone')}
            error={errors.lastName?.message}
            {...register('lastName')}
          />
          <Input
            label="رقم الهاتف"
            dir="ltr"
            value={user.phone}
            readOnly
            inputClassName="bg-stone"
            hint={editing ? 'الرقم اسم دخولك، فلا يُغيَّر.' : undefined}
          />
        </div>
        {editing ? (
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="quiet" onClick={cancel} disabled={update.isPending}>
              إلغاء
            </Button>
            <Button
              type="submit"
              variant="secondary"
              loading={update.isPending}
              loadingText="جارٍ الحفظ…"
              disabled={!isDirty}
            >
              حفظ
            </Button>
          </div>
        ) : null}
      </form>
    </section>
  );
}

/** «إجراءات الحساب»: change the password (by a code to the phone, G1) and sign out. */
function AccountActions({ phone }) {
  const navigate = useNavigate();
  const logout = useLogout();
  return (
    <section aria-labelledby="actions-title" className={cn(card, 'space-y-3 p-5 sm:p-6')}>
      <h2 id="actions-title" className="mb-2 text-lg font-bold">
        إجراءات الحساب
      </h2>
      {/* No "change password" endpoint: recovery sends a code to the same phone. Recovery is
          for signed-out users, and a new password ends every session anyway, so sign out first. */}
      <Button
        variant="quiet"
        fullWidth
        startIcon={<Lock aria-hidden="true" className="h-4 w-4" />}
        onClick={() => {
          logout();
          navigate(paths.forgotPassword, { state: { phone } });
        }}
      >
        تغيير كلمة المرور
      </Button>
      <p className="text-caption font-normal text-ink-muted">
        نرسل كوداً إلى رقمك، ثم تدخل من جديد بكلمة المرور الجديدة.
      </p>
      <Button
        variant="danger"
        fullWidth

        startIcon={<LogOut aria-hidden="true" className="h-4 w-4" />}
        onClick={() => {
          logout();
          navigate(paths.home, { replace: true });
        }}
      >
        تسجيل الخروج
      </Button>
    </section>
  );
}

/**
 * Profile (P2.7, G2), Figma «الملف الشخصي» (2026-12-05). The design's «عناويني» section is
 * left out: saved addresses are deferred (§2.4) and the backend has no address endpoints.
 */
export default function ProfilePage() {
  const me = useMe();

  return (
    <div className="bg-stone">
      <div className="container-page max-w-[1200px] space-y-6 py-8">
        {me.isPending ? (
          <div role="status" aria-busy="true" className="space-y-6">
            <span className="sr-only">جارٍ تحميل الملف الشخصي…</span>
            <Skeleton className="h-36 rounded-card" />
            <Skeleton className="h-20 rounded-card" />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <Skeleton className="h-48 rounded-card" />
              <Skeleton className="h-48 rounded-card" />
            </div>
          </div>
        ) : me.isError ? (
          <ErrorState error={me.error} onRetry={() => me.refetch()} retrying={me.isFetching} />
        ) : (
          <>
            <IdentityCard user={me.data} />
            <QuickLinks role={me.data.role} />
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <PersonalInfo user={me.data} />
              <AccountActions phone={me.data.phone} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
