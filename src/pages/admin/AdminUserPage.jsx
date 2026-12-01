import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Ban, CalendarSearch, Phone, SearchX, ShieldCheck, UserRoundX } from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { ROLES } from '@/constants/roles';
import { paths } from '@/routes/routePaths';
import { useAdminUser, useSetBan } from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { formatDate } from '@/utils/formatDate';
import { formatNumber } from '@/utils/formatPrice';
import { telLink } from '@/utils/contactLinks';
import { cn } from '@/utils/cn';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * One user (P7.6): details, the no-show counter from the server (C40, OQ-05) and the ban
 * toggle (C43). There is no automatic ban: the admin decides.
 */
export default function AdminUserPage() {
  const { id } = useParams();
  const query = useAdminUser(id);
  const setBan = useSetBan(id);
  const [confirming, setConfirming] = useState(false);

  if (query.isPending) return <Skeleton className="h-64 rounded-card" />;
  if (query.isError) {
    return query.error?.code === ERROR_CODE.NOT_FOUND ? (
      <EmptyState icon={<SearchX className="h-9 w-9" />} title="لم نجد هذا المستخدم" />
    ) : (
      <ErrorState error={query.error} onRetry={() => query.refetch()} />
    );
  }
  const u = query.data;
  const isAdmin = u.role === ROLES.ADMIN;

  return (
    <div>
      <AdminPageHeader
        breadcrumbs={[
          { label: 'المستخدمون', to: paths.adminUsers },
          { label: u.fullName ?? u.phone },
        ]}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {u.fullName ?? '—'}
            <Badge tone="neutral">{ROLES.label(u.role)}</Badge>
            {u.isBanned ? (
              <Badge tone="danger" icon={<Ban className="h-3.5 w-3.5" />}>
                محظور
              </Badge>
            ) : null}
          </span>
        }
        subtitle={`عضو منذ ${formatDate(u.createdAt, 'date')}`}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
          <h2 className="mb-3 font-bold">التواصل</h2>
          <a
            href={telLink(u.phone)}
            className="inline-flex items-center gap-2 text-heading no-underline"
          >
            <Phone aria-hidden="true" className="h-5 w-5" />
            <bdi className="ltr-nums">{u.phone}</bdi>
          </a>
          <div className="mt-4">
            <Button
              to={`${paths.adminBookings}?phone=${encodeURIComponent(u.phone)}`}
              variant="quiet"
              size="sm"
              startIcon={<CalendarSearch aria-hidden="true" className="h-4 w-4" />}
            >
              حجوزاته
            </Button>
          </div>
        </section>

        <section
          className={cn(
            'rounded-card border bg-white p-5 shadow-soft',
            u.noShowCount > 0 ? 'border-status-danger/30' : 'border-stone-line/70',
          )}
        >
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <UserRoundX aria-hidden="true" className="h-5 w-5 text-status-danger" />
            مرات عدم الحضور
          </h2>
          <p
            className={cn(
              'ltr-nums text-[44px] font-extrabold leading-[52px]',
              u.noShowCount > 0 ? 'text-status-danger' : 'text-ink',
            )}
          >
            {formatNumber(u.noShowCount)}
          </p>
          <p className="text-caption font-normal text-ink-muted">
            لا حظر تلقائي. الإلغاء بسبب الشركة لا يُحسب هنا.
          </p>
        </section>

        <section className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <ShieldCheck aria-hidden="true" className="h-5 w-5 text-teal-700" />
            حالة الحساب
          </h2>
          {isAdmin ? (
            <p className="text-caption font-normal text-ink-muted">حساب الأدمن لا يُحظر.</p>
          ) : (
            <>
              <p className="mb-4 text-caption font-normal text-ink-muted">
                المحظور لا يدخل ولا يحجز، ويُخرج من جلسته عند أول طلب. سجله يبقى كما هو.
              </p>
              <Button
                variant={u.isBanned ? 'secondary' : 'quiet'}
                fullWidth
                onClick={() => {
                  setBan.reset();
                  setConfirming(true);
                }}
                className={
                  u.isBanned
                    ? undefined
                    : 'text-status-danger hover:border-status-danger/40 hover:bg-status-dangerBg'
                }
                startIcon={
                  u.isBanned ? (
                    <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <Ban aria-hidden="true" className="h-4 w-4" />
                  )
                }
              >
                {u.isBanned ? 'رفع الحظر' : 'حظر الحساب'}
              </Button>
            </>
          )}
        </section>
      </div>
      {confirming ? (
        <ConfirmDialog
          open
          onClose={() => setConfirming(false)}
          onConfirm={() =>
            setBan.mutate(!u.isBanned, {
              onSuccess: (updated) => {
                toast.success(updated.isBanned ? 'حُظر الحساب' : 'رُفع الحظر');
                setConfirming(false);
              },
            })
          }
          title={u.isBanned ? 'رفع الحظر؟' : 'حظر هذا الحساب؟'}
          description={u.isBanned ? 'يستطيع الدخول والحجز من جديد.' : 'لن يستطيع الدخول ولا الحجز.'}
          confirmLabel={u.isBanned ? 'رفع الحظر' : 'حظر'}
          tone={u.isBanned ? 'default' : 'danger'}
          loading={setBan.isPending}
          error={setBan.error}
        />
      ) : null}
    </div>
  );
}
