import { Link } from 'react-router-dom';
import { ArrowLeft, Boxes, Wrench } from 'lucide-react';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { useOwnerEarnings, useOwnerUnits } from '@/hooks/queries/useRoles';
import { formatDuration } from '@/utils/formatDuration';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * «أدواتي» (P8.4, G8): the owner's units with their state and how many times each was
 * rented, plus the amount due from the server (C59).
 */
export default function OwnerUnitsPage() {
  const units = useOwnerUnits();
  const earnings = useOwnerEarnings();

  return (
    <div className="max-w-4xl">
      <AdminPageHeader title="أدواتي" subtitle="أدواتك المودعة لدى الشركة، وحالة كل قطعة." />

      <Link
        to={paths.ownerEarnings}
        className="group mb-6 flex items-center justify-between gap-4 rounded-card bg-teal-700 p-5 text-white no-underline shadow-lift transition hover:no-underline hover:brightness-105"
      >
        <span>
          <span className="block text-caption text-white/80">مستحق لم يُصرف بعد</span>
          {earnings.data ? (
            <PriceDisplay
              amount={earnings.data.pendingTotal}
              size="lg"
              className="text-white [&_span]:text-white/80"
            />
          ) : (
            <Skeleton className="mt-1 h-8 w-32 bg-white/20" />
          )}
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold">
          أرباحي
          <ArrowLeft
            aria-hidden="true"
            className="h-4 w-4 transition-transform group-hover:-translate-x-1"
          />
        </span>
      </Link>

      {units.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-32 rounded-card" />
          <Skeleton className="h-32 rounded-card" />
        </div>
      ) : units.isError ? (
        <ErrorState error={units.error} onRetry={() => units.refetch()} />
      ) : !units.data.length ? (
        <EmptyState
          icon={<Boxes className="h-9 w-9" />}
          title="لا قطع مسجّلة باسمك"
          description="حين تودع أداة لدى الشركة يسجلها الأدمن هنا."
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {units.data.map((u) => (
            <li
              key={u.unitId}
              className="flex items-start gap-4 rounded-card border border-stone-line/70 bg-white p-5 shadow-soft"
            >
              <span
                aria-hidden="true"
                className="arch-soft flex h-16 w-14 shrink-0 items-end justify-center bg-teal-50 pb-2 text-teal-700"
              >
                <Wrench className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-bold">{u.toolName}</p>
                <p className="ltr-nums text-caption text-ink-muted">{u.code}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <StatusBadge domain={STATUS_DOMAIN.UNIT} value={u.status} />
                  <span className="text-caption font-normal text-ink-muted">
                    {u.rentalsCount
                      ? `أُجّرت ${formatDuration(u.rentalsCount, 'TIMES')}`
                      : 'لم تُؤجَّر بعد'}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
