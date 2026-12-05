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
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Today's board (P6.1), composed from the bookings list (OQ-53: no dashboard endpoint).
 * The header shows at once and each part fills in as its own request answers:
 * waiting for handover, active, ending soon (to call, C29), overdue, and open technician
 * requests. Refreshes every 30 s while visible (§5.5).
 */
/** A part's count for its tile: null while loading, NaN when it failed. */
const countOf = (q) => (q.isError && !q.data ? Number.NaN : (q.data?.length ?? null));

/** A part's props for its section: entries once loaded, the error with a retry otherwise. */
const sectionOf = (q) => ({
  entries: q.data,
  error: q.isError && !q.data ? q.error : null,
  onRetry: () => q.refetch(),
});

export default function AdminDashboardPage() {
  const board = useAdminDashboard();
  const parts = Object.values(board);
  const fetching = parts.some((q) => q.isFetching);
  const updatedAt = Math.max(...parts.map((q) => q.dataUpdatedAt || 0));
  const requests = board.openRequests;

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
              className={fetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}
            />
            تتحدث تلقائياً كل {appConfig.polling.adminDashboard / 1000} ثانية
            {updatedAt ? ` · آخر تحديث ${formatDate(updatedAt, 'time')}` : null}
          </p>
        }
      />

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-5">
        <StatTile
          icon={ArrowUpFromLine}
          label="بانتظار التسليم"
          count={countOf(board.awaitingHandover)}
          href="#handovers"
        />
        <StatTile icon={Timer} label="جارية الآن" count={countOf(board.active)} href="#active" />
        <StatTile
          icon={AlarmClock}
          label="متأخرة"
          count={countOf(board.overdue)}
          tone="danger"
          href="#overdue"
        />
        <StatTile
          icon={PhoneCall}
          label="تنتهي قريباً"
          count={countOf(board.endingSoon)}
          tone="orange"
          href="#ending"
        />
        <StatTile
          icon={Wrench}
          label="طلبات فني مفتوحة"
          count={countOf(board.openRequests)}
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
          {...sectionOf(board.awaitingHandover)}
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
          {...sectionOf(board.overdue)}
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
          {...sectionOf(board.endingSoon)}
          timeField="endTime"
          timeLabel="ينتهي"
          emptyText="لا حجوزات تنتهي خلال الساعتين القادمتين."
        />
        <DashboardSection
          id="active"
          title="جارية الآن"
          icon={Timer}
          {...sectionOf(board.active)}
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
                {requests.data ? (
                  <span className="ltr-nums ms-2 rounded-full bg-stone px-2 py-0.5 text-caption text-ink-muted">
                    {formatNumber(requests.data.length)}
                  </span>
                ) : null}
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
          {requests.isError && !requests.data ? (
            <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
              <p className="text-caption text-status-danger">تعذّر تحميل الطلبات.</p>
              <Button size="sm" variant="quiet" onClick={() => requests.refetch()}>
                إعادة المحاولة
              </Button>
            </div>
          ) : !requests.data ? (
            <div role="status" aria-label="جارٍ تحميل طلبات الفني" className="space-y-2 p-4">
              <Skeleton className="h-10 rounded-control" />
            </div>
          ) : requests.data.length ? (
            <ul className="divide-y divide-stone-line/60">
              {requests.data.map((r) => (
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
