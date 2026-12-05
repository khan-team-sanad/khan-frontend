import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarPlus, ChevronLeft, History } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { useMyBookings } from '@/hooks/queries/useBookings';
import { useAuthStore } from '@/store/authStore';
import { formatDuration } from '@/utils/formatDuration';
import { formatNumber } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import { BookingCard, BookingCardSkeleton } from '@/components/booking/BookingCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Reveal } from '@/components/ui/Reveal';
import { LOGO_MARK_PATHS, LOGO_MARK_VIEWBOX } from '@/components/layout/logoPaths';

const TABS = [
  { param: 'current', label: 'الحالية' },
  { param: 'past', label: 'السابقة' },
];

function pageFrom(value) {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** A count chip on the dark header: a coloured dot, the number, the label. */
function CountChip({ dot, count, label }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-caption">
      <span aria-hidden="true" className={cn('h-2 w-2 rounded-full', dot)} />
      <bdi className="ltr-nums font-bold">{formatNumber(count)}</bdi>
      <span className="font-normal text-white/75">{label}</span>
    </span>
  );
}

/** A titled group of bookings: dot, title, count on the other side, then the cards. */
function Section({ id, dot, title, countText, featured = false, rows }) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={id} className="flex items-center gap-2 text-lg font-bold">
          <span aria-hidden="true" className={cn('h-2.5 w-2.5 rounded-full', dot)} />
          {title}
        </h2>
        <span className="text-caption font-normal text-ink-muted">{countText}</span>
      </div>
      <ul
        className={cn('grid gap-4', featured ? 'md:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3')}
      >
        {rows.map((b, i) => (
          <Reveal as="li" key={b.id} delay={Math.min(i, 5) * 0.04}>
            <BookingCard booking={b} featured={featured} />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/**
 * «حجوزاتي» (P5.1), Figma «حجوزاتي» (2026-12-05): a dark header with the counts and the
 * current/past switch (in the URL), then «قيد التنفيذ الآن» (ACTIVE, large cards) and
 * «حجوزات مؤكّدة» (CONFIRMED); «السابقة» lists returned, cancelled and no-show bookings,
 * paged. Loading, empty and error states (R8).
 */
export default function MyBookingsPage() {
  const user = useAuthStore((s) => s.user);
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.param === params.get('tab')) ?? TABS[0];
  const past = tab.param === 'past';
  const page = pageFrom(params.get('page'));
  const query = useMyBookings({ page });

  let body;
  if (query.isPending) {
    body = (
      <div role="status" aria-busy="true" className="grid gap-4 md:grid-cols-2">
        <span className="sr-only">جارٍ تحميل الحجوزات…</span>
        <BookingCardSkeleton featured />
        <BookingCardSkeleton featured />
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
  } else if (past) {
    const list = query.data.past;
    body = list.items.length ? (
      <div className={cn('space-y-6', query.isPlaceholderData && 'opacity-60')}>
        <Section
          id="past-title"
          dot="bg-stone-line"
          title="حجوزات سابقة"
          countText={formatDuration(list.total, 'BOOKING')}
          rows={list.items}
        />
        <Pagination
          page={page}
          pageCount={list.pageCount}
          onChange={(p) => setParams({ tab: 'past', ...(p > 1 ? { page: String(p) } : {}) })}
        />
      </div>
    ) : (
      <EmptyState
        icon={<History className="h-9 w-9" />}
        title="لا حجوزات سابقة"
        description="الحجوزات المُعادة والملغاة تظهر هنا."
      />
    );
  } else {
    const { active, confirmed } = query.data;
    body =
      active.length || confirmed.length ? (
        <div className="space-y-10">
          {active.length ? (
            <Section
              id="active-title"
              dot="bg-status-available"
              title="قيد التنفيذ الآن"
              countText={formatDuration(active.length, 'BOOKING')}
              featured
              rows={active}
            />
          ) : null}
          {confirmed.length ? (
            <Section
              id="confirmed-title"
              dot="bg-orange"
              title="حجوزات مؤكّدة"
              countText={formatDuration(confirmed.length, 'BOOKING')}
              rows={confirmed}
            />
          ) : null}
        </div>
      ) : (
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
      );
  }

  return (
    <div className="bg-stone">
      <div className="container-page max-w-[1200px] space-y-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="مسار التنقل" className="text-caption font-normal text-ink-muted">
            <ol className="flex items-center gap-1.5">
              <li>
                <Link to={paths.accountProfile} className="text-ink-muted">
                  حسابي
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronLeft className="h-3.5 w-3.5" />
              </li>
              <li aria-current="page" className="text-ink">
                حجوزاتي
              </li>
            </ol>
          </nav>
          <Button
            to={paths.accountProfile}
            variant="quiet"
            size="sm"
            startIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}
          >
            العودة للملف الشخصي
          </Button>
        </div>

        <section
          aria-label="ملخص الحجوزات"
          className="relative overflow-hidden rounded-card bg-ink px-5 py-6 text-white shadow-lift sm:px-8"
        >
          <svg
            aria-hidden="true"
            viewBox={LOGO_MARK_VIEWBOX}
            fill="currentColor"
            className="pointer-events-none absolute -bottom-6 end-4 h-32 w-auto text-white/[0.06]"
          >
            {LOGO_MARK_PATHS.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </svg>
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="min-w-0">
              <h1 className="text-heading sm:text-[28px] sm:leading-10">حجوزاتي</h1>
              {user ? (
                <p className="text-caption font-normal text-white/70">
                  <span dir="auto">{user.fullName}</span>
                  {user.fullName ? ' · ' : null}
                  <bdi className="ltr-nums">{user.phone}</bdi>
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {query.data ? (
                <>
                  <CountChip
                    dot="bg-status-available"
                    count={query.data.active.length}
                    label="جارٍ الآن"
                  />
                  <CountChip dot="bg-orange" count={query.data.confirmed.length} label="مؤكَّد" />
                </>
              ) : null}
              <div
                role="tablist"
                aria-label="الحجوزات"
                className="inline-flex rounded-full border border-white/15 bg-white/5 p-1"
              >
                {TABS.map((t) => {
                  const selected = t.param === tab.param;
                  return (
                    <button
                      key={t.param}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setParams(t.param === 'current' ? {} : { tab: t.param })}
                      className={cn(
                        'rounded-full px-4 py-1.5 text-caption font-semibold transition',
                        selected ? 'bg-teal-700 text-white' : 'text-white/70 hover:text-white',
                      )}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <div role="tabpanel" aria-label={tab.label}>
          {body}
        </div>
      </div>
    </div>
  );
}
