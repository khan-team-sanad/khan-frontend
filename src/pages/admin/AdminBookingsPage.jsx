import { Link, useSearchParams } from 'react-router-dom';
import { AlarmClock, Building2, CalendarSearch, Search, Truck, X } from 'lucide-react';
import { BOOKING_STATUS } from '@/constants/bookingStatus';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { useAdminBookings } from '@/hooks/queries/useAdmin';
import { useDebounce } from '@/hooks/ui/useDebounce';
import { formatDate } from '@/utils/formatDate';
import { rentalScheduleText } from '@/utils/rentalSchedule';
import { formatNumber } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';

const FILTERS = ['status', 'deliveryMethod', 'overdue', 'from', 'to', 'search'];
const control =
  'min-h-10 rounded-control border border-stone-line bg-white px-3 text-body outline-none transition focus:border-teal-700';

function pageFrom(value) {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/**
 * Bookings table (P6.2) on GET /admin/bookings: status, delivery method, overdue, date range
 * and one search box (code or phone, the backend's `search`) live in the URL.
 */
export default function AdminBookingsPage() {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(FILTERS.map((k) => [k, params.get(k) ?? '']));
  const page = pageFrom(params.get('page'));
  const search = useDebounce(values.search, 300);
  const query = useAdminBookings({
    ...values,
    overdue: values.overdue === '1',
    search: search.trim(),
    page,
  });

  const set = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete('page');
        return next;
      },
      { replace: key === 'search' },
    );
  const anyFilter = FILTERS.some((k) => values[k]);

  return (
    <div>
      <AdminPageHeader
        title="الحجوزات"
        subtitle={query.data ? `${formatNumber(query.data.total)} حجزاً` : ' '}
      />

      <div className="filter-bar mb-5 flex flex-wrap items-end gap-3 rounded-card border border-stone-line/70 bg-white p-4 shadow-soft">
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">الحالة</span>
          <select
            value={values.status}
            onChange={(e) => set('status', e.target.value)}
            className={control}
          >
            <option value="">كل الحالات</option>
            {BOOKING_STATUS.values.map((s) => (
              <option key={s} value={s}>
                {BOOKING_STATUS.label(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">التسليم</span>
          <select
            value={values.deliveryMethod}
            onChange={(e) => set('deliveryMethod', e.target.value)}
            className={control}
          >
            <option value="">الكل</option>
            {DELIVERY_METHOD.values.map((m) => (
              <option key={m} value={m}>
                {DELIVERY_METHOD.label(m)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">من تاريخ</span>
          <input
            type="date"
            dir="ltr"
            value={values.from}
            onChange={(e) => set('from', e.target.value)}
            className={control}
          />
        </label>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">إلى تاريخ</span>
          <input
            type="date"
            dir="ltr"
            value={values.to}
            onChange={(e) => set('to', e.target.value)}
            className={control}
          />
        </label>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">رمز الحجز أو هاتف الزبون</span>
          <span className="relative block">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              value={values.search}
              onChange={(e) => set('search', e.target.value)}
              placeholder="KH-1004 أو 09…"
              dir="ltr"
              className={cn(control, 'w-56 ps-9')}
            />
          </span>
        </label>
        <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-control border border-stone-line bg-white px-3">
          <input
            type="checkbox"
            checked={values.overdue === '1'}
            onChange={(e) => set('overdue', e.target.checked ? '1' : '')}
            className="h-4 w-4 accent-teal-700"
          />
          <AlarmClock aria-hidden="true" className="h-4 w-4 text-status-danger" />
          المتأخرة فقط
        </label>
        {anyFilter ? (
          <button
            type="button"
            onClick={() => setParams({})}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-control px-3 text-teal-700 hover:bg-teal-50"
          >
            <X aria-hidden="true" className="h-4 w-4" />
            مسح الفلاتر
          </button>
        ) : null}
      </div>

      {query.isPending ? (
        <div role="status" aria-busy="true" className="space-y-2">
          <span className="sr-only">جارٍ تحميل الحجوزات…</span>
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-control" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState
          title="تعذّر تحميل الحجوزات"
          error={query.error}
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      ) : !query.data.items.length ? (
        <EmptyState
          icon={<CalendarSearch className="h-9 w-9" />}
          title="لا حجوزات مطابقة"
          description={anyFilter ? 'غيّر الفلاتر أو امسحها.' : 'لم يُنشأ أي حجز بعد.'}
        />
      ) : (
        <>
          <div
            className={cn(
              'overflow-x-auto rounded-card border border-stone-line/70 bg-white shadow-soft',
              query.isPlaceholderData && 'opacity-60',
            )}
          >
            <table className="w-full min-w-[960px] text-start">
              <thead className="bg-stone/70 text-caption text-ink-muted">
                <tr>
                  {['الرمز', 'الزبون', 'الإيجار', 'النهاية', 'التسليم', 'الحالة', 'المبلغ'].map(
                    (h) => (
                      <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-line/60">
                {query.data.items.map((b) => {
                  const driver =
                    b.deliveryMethod === DELIVERY_METHOD.DELIVERY ||
                    b.returnMethod === RETURN_METHOD.COLLECTION;
                  const amount =
                    b.status === BOOKING_STATUS.CONFIRMED ? b.amountDueAtHandover : b.rentalTotal;
                  return (
                    <tr key={b.id} className="transition hover:bg-teal-50/40">
                      <td className="px-4 py-3">
                        <Link
                          to={paths.adminBooking(b.id)}
                          className="ltr-nums font-extrabold text-ink"
                        >
                          {b.code}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-semibold">{b.customer.fullName ?? '—'}</span>
                        {b.customer.phone ? (
                          <span className="ltr-nums block text-caption font-normal text-ink-muted">
                            {b.customer.phone}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-caption font-normal">
                        {rentalScheduleText(b)}
                      </td>
                      <td className="px-4 py-3 text-caption font-normal">
                        {b.endTime ? formatDate(b.endTime) : '—'}
                        {b.isOverdue ? (
                          <span className="ms-2 rounded-full bg-status-dangerBg px-2 py-0.5 text-status-danger">
                            متأخر
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center gap-1.5 text-caption font-normal"
                          title={`${DELIVERY_METHOD.label(b.deliveryMethod)} · ${RETURN_METHOD.label(b.returnMethod)}`}
                        >
                          {driver ? (
                            <Truck aria-hidden="true" className="h-4 w-4 text-teal-700" />
                          ) : (
                            <Building2 aria-hidden="true" className="h-4 w-4 text-ink-muted" />
                          )}
                          {driver ? 'سائق' : 'المقر'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge domain={STATUS_DOMAIN.BOOKING} value={b.status} />
                      </td>
                      <td className="px-4 py-3">
                        {/* Before handover: what is due in cash; afterwards: the rental total. */}
                        {typeof amount === 'number' ? (
                          <PriceDisplay amount={amount} size="sm" className="font-bold text-ink" />
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageCount={query.data.pageCount}
            onChange={(p) =>
              setParams((prev) => {
                const next = new URLSearchParams(prev);
                if (p > 1) next.set('page', String(p));
                else next.delete('page');
                return next;
              })
            }
            className="pt-6"
          />
        </>
      )}
    </div>
  );
}
