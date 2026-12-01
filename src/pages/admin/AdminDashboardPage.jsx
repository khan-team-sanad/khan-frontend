import { Link } from 'react-router-dom';
import {
  AlarmClock,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  PhoneCall,
  RefreshCw,
  Wrench,
} from 'lucide-react';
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
 * Today's board (P6.1): handovers and returns of the day, overdue, ending soon (to call,
 * C29), affected bookings (C28, C38) and unfulfilled technician requests (C17).
 * Refreshes every 30 s while visible (§5.5).
 */
export default function AdminDashboardPage() {
  const query = useAdminDashboard();

  if (query.isPending) {
    return (
      <div role="status" aria-busy="true" className="space-y-6">
        <span className="sr-only">جارٍ تحميل لوحة اليوم…</span>
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-3 gap-4 xl:grid-cols-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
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
  const unfulfilled = d.unfulfilledTechRequests;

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

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-6">
        <StatTile
          icon={ArrowUpFromLine}
          label="تسليمات اليوم"
          count={d.todayHandovers.length}
          href="#handovers"
        />
        <StatTile
          icon={ArrowDownToLine}
          label="إرجاعات اليوم"
          count={d.todayReturns.length}
          href="#returns"
        />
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
          icon={AlertTriangle}
          label="حجوزات متأثرة"
          count={d.affectedBookings.length}
          tone="danger"
          href="#affected"
        />
        <StatTile
          icon={Wrench}
          label="طلبات فني لم تُنفّذ"
          count={unfulfilled.length}
          tone="ink"
          href="#unfulfilled"
        />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <DashboardSection
          id="handovers"
          title="تسليمات اليوم"
          icon={ArrowUpFromLine}
          entries={d.todayHandovers}
          emptyText="لا تسليمات اليوم."
        />
        <DashboardSection
          id="returns"
          title="إرجاعات اليوم"
          icon={ArrowDownToLine}
          entries={d.todayReturns}
          timeField="endTime"
          timeLabel="ينتهي"
          emptyText="لا إرجاعات اليوم."
        />
        <DashboardSection
          id="overdue"
          title="متأخرة عن موعد الإرجاع"
          description="الغرامة تُحسب عند الإرجاع حسب وقت التأخير."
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
          emptyText="لا حجوزات تنتهي خلال الساعات القادمة."
        />
        <DashboardSection
          id="affected"
          title="حجوزات متأثرة"
          description="قطعة في الصيانة أو مفقودة أو لم ترجع بعد. عالجها يدوياً: بديل أو انتظار أو إلغاء."
          icon={AlertTriangle}
          tone="danger"
          entries={d.affectedBookings}
          emptyText="لا حجوزات متأثرة."
        />
        <section
          id="unfulfilled"
          aria-labelledby="unfulfilled-title"
          className="scroll-mt-24 overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft"
        >
          <header className="flex items-center gap-3 border-b border-stone-line/70 px-4 py-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white"
            >
              <Wrench className="h-[18px] w-[18px]" />
            </span>
            <div className="flex-1">
              <h2 id="unfulfilled-title" className="font-bold">
                طلبات فني لم تُنفّذ
                <span className="ltr-nums ms-2 rounded-full bg-stone px-2 py-0.5 text-caption text-ink-muted">
                  {formatNumber(unfulfilled.length)}
                </span>
              </h2>
              <p className="text-caption font-normal text-ink-muted">
                طلب مفتوح تجاوز موعد بداية حجزه دون أن يقبله فنّي.
              </p>
            </div>
            <Link to={`${paths.adminTechRequests}?status=UNFULFILLED`} className="text-caption">
              كل الطلبات
            </Link>
          </header>
          {unfulfilled.length ? (
            <ul className="divide-y divide-stone-line/60">
              {unfulfilled.map((r) => (
                <li key={r.requestId} className="flex items-center justify-between gap-3 px-4 py-3">
                  <Link to={paths.adminBooking(r.bookingId)} className="ltr-nums font-extrabold">
                    {r.code}
                  </Link>
                  <span className="text-caption font-normal text-ink-muted">
                    بدأ {formatDate(r.startTime, 'weekdayDateTime')}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-caption font-normal text-ink-muted">
              لا طلبات متأخرة.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
