import { useSearchParams } from 'react-router-dom';
import { CalendarPlus, History } from 'lucide-react';
import { BOOKING_SCOPE } from '@/constants/bookingStatus';
import { paths } from '@/routes/routePaths';
import { useBookings } from '@/hooks/queries/useBookings';
import { AccountShell } from '@/components/account/AccountShell';
import { BookingCard, BookingCardSkeleton } from '@/components/booking/BookingCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Reveal } from '@/components/ui/Reveal';
import { cn } from '@/utils/cn';

const TABS = [
  { scope: BOOKING_SCOPE.CURRENT, param: 'current', label: 'الحالية' },
  { scope: BOOKING_SCOPE.PAST, param: 'past', label: 'السابقة' },
];

function pageFrom(value) {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/**
 * «حجوزاتي» (P5.1): current and past tabs in the URL, a card per booking, paging, and the
 * three states (R8).
 */
export default function MyBookingsPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.param === params.get('tab')) ?? TABS[0];
  const page = pageFrom(params.get('page'));
  const query = useBookings({ scope: tab.scope, page });

  const select = (t) => setParams(t.param === 'current' ? {} : { tab: t.param });

  let body;
  if (query.isPending) {
    body = (
      <div role="status" aria-busy="true" className="space-y-3">
        <span className="sr-only">جارٍ تحميل الحجوزات…</span>
        {[0, 1, 2].map((i) => (
          <BookingCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (query.isError) {
    body = (
      <ErrorState
        title="تعذّر تحميل الحجوزات"
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
      />
    );
  } else if (!query.data.items.length) {
    body =
      tab.scope === BOOKING_SCOPE.CURRENT ? (
        <EmptyState
          icon={<CalendarPlus className="h-9 w-9" />}
          title="لا حجوزات حالية"
          description="حين تحجز أدوات تظهر هنا مع موعدها وحالتها."
          action={
            <Button to={paths.tools} variant="secondary">
              تصفّح الأدوات
            </Button>
          }
        />
      ) : (
        <EmptyState
          icon={<History className="h-9 w-9" />}
          title="لا حجوزات سابقة"
          description="الحجوزات المُعادة والملغاة تظهر هنا."
        />
      );
  } else {
    body = (
      <>
        <ul className={cn('space-y-3', query.isPlaceholderData && 'opacity-60')}>
          {query.data.items.map((b, i) => (
            <Reveal as="li" key={b.id} delay={Math.min(i, 5) * 0.04}>
              <BookingCard booking={b} />
            </Reveal>
          ))}
        </ul>
        <Pagination
          page={page}
          pageCount={query.data.pageCount}
          onChange={(p) =>
            setParams({
              ...(tab.param === 'past' ? { tab: 'past' } : {}),
              ...(p > 1 ? { page: String(p) } : {}),
            })
          }
          className="pt-6"
        />
      </>
    );
  }

  return (
    <AccountShell title="حجوزاتي">
      <div className="mx-auto max-w-3xl">
        <div
          role="tablist"
          aria-label="الحجوزات"
          className="mb-6 inline-flex rounded-full bg-white p-1 shadow-soft"
        >
          {TABS.map((t) => {
            const active = t.param === tab.param;
            return (
              <button
                key={t.param}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => select(t)}
                className={cn(
                  'rounded-full px-5 py-2 font-semibold transition',
                  active ? 'bg-teal-700 text-white shadow-soft' : 'text-ink-muted hover:text-ink',
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>
        <div role="tabpanel" aria-label={tab.label}>
          {body}
        </div>
      </div>
    </AccountShell>
  );
}
