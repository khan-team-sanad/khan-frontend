import { Link } from 'react-router-dom';
import { AlarmClock, ArrowUpFromLine, PhoneCall, RefreshCw, Timer, Wrench } from 'lucide-react';
import { TECHNICIAN_REQUEST_STATUS } from '@/constants/technicianRequestStatus';
import { paths } from '@/routes/routePaths';
import { appConfig } from '@/config/appConfig';
import { useAdminDashboard } from '@/hooks/queries/useAdmin';
import { formatDate } from '@/utils/formatDate';
import { formatNumber } from '@/utils/formatPrice';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DashboardSection, StatTile } from '@/components/admin/DashboardSections';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Today's board (P6.1), composed from the bookings list (OQ-53: no dashboard endpoint):
 * waiting for handover, active, ending soon (to call, C29), overdue, and open technician
 * requests. Refreshes every 30 s while visible (§5.5).
 */
export default function AdminDashboardPage() {
  const query = useAdminDashboard();

  if (query.isPending) {
    return (
      <div role="status" aria-busy="true" className="space-y-6">
        <span className="sr-only">جارٍ تحميل لوحة اليوم…</span>
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-3 gap-4 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 rounded-card" />
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <Skeleton className="h-64 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </div>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        title="تعذّر تحميل لوحة اليوم"
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  const d = query.data;

  return (
    <div>
      <AdminPageHeader
        title="لوحة اليوم"
        subtitle={formatDate(new Date(), 'date')}
        meta={
          <p
            className="flex items-center gap-1.5 text-caption font-normal text-ink-muted"
            aria-live="polite"
          >
            <RefreshCw
              aria-hidden="true"
              className={query.isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}
            />
            تتحدث تلقائياً كل {appConfig.polling.adminDashboard / 1000} ثانية · آخر تحديث{' '}
            {formatDate(query.dataUpdatedAt, 'time')}
          </p>
        }
      />

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-5">
        <StatTile
          icon={ArrowUpFromLine}
          label="بانتظار التسليم"
          count={d.awaitingHandover.length}
          href="#handovers"
        />
        <StatTile icon={Timer} label="جارية الآن" count={d.active.length} href="#active" />
        <StatTile
          icon={AlarmClock}
          label="متأخرة"
          count={d.overdue.length}
          tone="danger"
          href="#overdue"
        />
        <StatTile
          icon={PhoneCall}
          label="تنتهي قريباً"
          count={d.endingSoon.length}
          tone="orange"
          href="#ending"
        />
        <StatTile
          icon={Wrench}
          label="طلبات فني مفتوحة"
          count={d.openRequests.length}
          tone="ink"
          href="#requests"
        />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <DashboardSection
          id="handovers"
          title="بانتظار التسليم"
          description="حجوزات مؤكَّدة لم تُسلَّم بعد. يبدأ وقت الإيجار لحظة التسليم."
          icon={ArrowUpFromLine}
          entries={d.awaitingHandover}
          timeField="confirmedAt"
          timeLabel="أُكّد"
          emptyText="لا حجوزات بانتظار التسليم."
        />
        <DashboardSection
          id="overdue"
          title="متأخرة عن موعد الإرجاع"
          description="الغرامة يحسبها الخادم عند تسجيل الإرجاع."
          icon={AlarmClock}
          tone="danger"
          entries={d.overdue}
          timeField="endTime"
          timeLabel="انتهى"
          emptyText="لا حجوزات متأخرة."
        />
        <DashboardSection
          id="ending"
          title="تنتهي قريباً"
          description="اتصل بالزبون لتأكيد موعد الإرجاع."
          icon={PhoneCall}
          tone="orange"
          entries={d.endingSoon}
          timeField="endTime"
          timeLabel="ينتهي"
          emptyText="لا حجوزات تنتهي خلال الساعتين القادمتين."
        />
        <DashboardSection
          id="active"
          title="جارية الآن"
          icon={Timer}
          entries={d.active}
          timeField="endTime"
          timeLabel="ينتهي"
          emptyText="لا حجوزات جارية."
        />
        <section
          id="requests"
          aria-labelledby="requests-title"
          className="scroll-mt-24 overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft xl:col-span-2"
        >
          <header className="flex items-center gap-3 border-b border-stone-line/70 px-4 py-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white"
            >
              <Wrench className="h-[18px] w-[18px]" />
            </span>
            <div className="flex-1">
              <h2 id="requests-title" className="font-bold">
                طلبات فني مفتوحة
                <span className="ltr-nums ms-2 rounded-full bg-stone px-2 py-0.5 text-caption text-ink-muted">
                  {formatNumber(d.openRequests.length)}
                </span>
              </h2>
              <p className="text-caption font-normal text-ink-muted">
                لم يقبلها فنّي بعد. تظهر للفنيين بعد نصف ساعة من تأكيد الحجز.
              </p>
            </div>
            <Link
              to={`${paths.adminTechRequests}?status=${TECHNICIAN_REQUEST_STATUS.OPEN}`}
              className="text-caption"
            >
              كل الطلبات
            </Link>
          </header>
          {d.openRequests.length ? (
            <ul className="divide-y divide-stone-line/60">
              {d.openRequests.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  {r.bookingId ? (
                    <Link to={paths.adminBooking(r.bookingId)} className="ltr-nums font-extrabold">
                      {r.bookingCode}
                    </Link>
                  ) : (
                    <span className="ltr-nums font-extrabold">{r.bookingCode}</span>
                  )}
                  {r.confirmedAt ? (
                    <span className="text-caption font-normal text-ink-muted">
                      أُكّد {formatDate(r.confirmedAt, 'weekdayDateTime')}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-caption font-normal text-ink-muted">
              لا طلبات مفتوحة.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
