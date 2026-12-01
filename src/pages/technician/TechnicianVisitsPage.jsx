import { Link, useSearchParams } from 'react-router-dom';
import { CalendarCheck, ChevronLeft, History } from 'lucide-react';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { useVisits } from '@/hooks/queries/useRoles';
import { formatDate } from '@/utils/formatDate';
import { cn } from '@/utils/cn';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';

const TABS = [
  { scope: 'UPCOMING', param: '', label: 'القادمة' },
  { scope: 'PAST', param: 'past', label: 'السابقة' },
];

/** «زياراتي» (P8.3): upcoming and past visits. */
export default function TechnicianVisitsPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'past' ? TABS[1] : TABS[0];
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const query = useVisits(tab.scope, page);

  return (
    <div className="max-w-3xl">
      <AdminPageHeader title="زياراتي" />
      <div
        role="tablist"
        aria-label="الزيارات"
        className="mb-5 inline-flex rounded-full bg-white p-1 shadow-soft"
      >
        {TABS.map((t) => (
          <button
            key={t.scope}
            type="button"
            role="tab"
            aria-selected={tab.scope === t.scope}
            onClick={() => setParams(t.param ? { tab: t.param } : {})}
            className={cn(
              'rounded-full px-5 py-2 font-semibold transition',
              tab.scope === t.scope ? 'bg-teal-700 text-white' : 'text-ink-muted hover:text-ink',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {query.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-20 rounded-card" />
          <Skeleton className="h-20 rounded-card" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : !query.data.items.length ? (
        <EmptyState
          icon={
            tab.scope === 'UPCOMING' ? (
              <CalendarCheck className="h-9 w-9" />
            ) : (
              <History className="h-9 w-9" />
            )
          }
          title={tab.scope === 'UPCOMING' ? 'لا زيارات قادمة' : 'لا زيارات سابقة'}
          description={tab.scope === 'UPCOMING' ? 'اقبل طلباً مفتوحاً ليظهر هنا.' : undefined}
        />
      ) : (
        <>
          <ul className="space-y-3">
            {query.data.items.map((v) => (
              <li key={v.id}>
                <Link
                  to={paths.technicianVisit(v.id)}
                  className="group flex items-center gap-4 rounded-card border border-stone-line/70 bg-white p-4 text-ink no-underline shadow-soft transition hover:border-teal-300 hover:no-underline"
                >
                  <span className="flex-1">
                    <span className="ltr-nums block font-extrabold">{v.bookingCode}</span>
                    <span className="block text-caption font-normal text-ink-muted">
                      {formatDate(v.startTime, 'weekdayDateTime')}
                    </span>
                  </span>
                  <StatusBadge domain={STATUS_DOMAIN.TECH_REQUEST} value={v.status} />
                  <ChevronLeft
                    aria-hidden="true"
                    className="h-5 w-5 text-ink-muted group-hover:text-teal-700"
                  />
                </Link>
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            pageCount={query.data.pageCount}
            onChange={(p) =>
              setParams({
                ...(tab.param ? { tab: tab.param } : {}),
                ...(p > 1 ? { page: String(p) } : {}),
              })
            }
            className="pt-6"
          />
        </>
      )}
    </div>
  );
}
