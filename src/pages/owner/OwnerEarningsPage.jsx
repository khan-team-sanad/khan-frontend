import { useSearchParams } from 'react-router-dom';
import { Banknote, CheckCircle2, Clock, Wallet } from 'lucide-react';
import { EARNING_STATUS } from '@/constants/earningStatus';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { useOwnerEarnings, useOwnerPayouts, useOwnerSummary } from '@/hooks/queries/useRoles';
import { formatDate } from '@/utils/formatDate';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { PayoutsList } from '@/components/common/PayoutsList';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

function EarningRow({ e }) {
  const paid = e.status === EARNING_STATUS.PAID;
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-4">
      <span
        aria-hidden="true"
        className={`flex h-10 w-10 items-center justify-center rounded-full ${paid ? 'bg-status-availableBg text-status-available' : 'bg-stone text-ink-muted'}`}
      >
        {paid ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{e.toolName}</span>
        <span className="block text-caption font-normal text-ink-muted">
          <bdi className="ltr-nums">{e.bookingCode}</bdi> ·{' '}
          {paid
            ? `صُرف ${formatDate(e.paidAt, 'date')}`
            : `استُحق ${formatDate(e.createdAt, 'date')}`}
        </span>
      </span>
      <StatusBadge domain={STATUS_DOMAIN.EARNING} value={e.status} />
      <PriceDisplay amount={e.amount} className="text-ink" />
    </li>
  );
}

/**
 * «أرباحي» (P8.4, G8, C59, C62): due (PENDING) and paid (PAID, with its date). An earning
 * appears at handover, not at return (C62). The due total is the server's (R3).
 */
export default function OwnerEarningsPage() {
  const [params, setParams] = useSearchParams();
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const query = useOwnerEarnings();
  const summary = useOwnerSummary();
  const payouts = useOwnerPayouts(page);
  const items = query.data?.items ?? [];
  const pending = items.filter((e) => e.status === EARNING_STATUS.PENDING);
  const paid = items.filter((e) => e.status === EARNING_STATUS.PAID);
  const pendingTotal = summary.data?.pendingTotal;

  return (
    <div className="max-w-4xl">
      <AdminPageHeader
        title="أرباحي"
        subtitle="حصتك من إيجار قطعك، تُستحق حين تُسلَّم الأداة للزبون."
      />
      <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-card bg-ink p-6 text-white shadow-lift">
        <span className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-700"
          >
            <Wallet className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-caption text-teal-300">المستحق لم يُصرف</span>
            {summary.isPending ? (
              <Skeleton className="mt-1 h-8 w-32 bg-white/20" />
            ) : typeof pendingTotal === 'number' ? (
              <PriceDisplay
                amount={pendingTotal}
                size="lg"
                className="text-white [&_span]:text-white/70"
              />
            ) : (
              <span className="text-heading">—</span>
            )}
          </span>
        </span>
        <span className="text-caption font-normal text-white/70">
          تصرفه الإدارة نقداً، فيظهر هنا «مدفوع» بتاريخه.
        </span>
      </section>

      {query.isPending ? (
        <div role="status" aria-label="جارٍ تحميل الأرباح" className="space-y-3">
          <Skeleton className="h-20 rounded-card" />
          <Skeleton className="h-20 rounded-card" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : !items.length ? (
        <EmptyState
          icon={<Banknote className="h-9 w-9" />}
          title="لا أرباح بعد"
          description="تظهر الأرباح هنا حين تُسلَّم إحدى قطعك لزبون."
        />
      ) : (
        <div className="space-y-6">
          {[
            ['مستحقة', pending],
            ['مدفوعة', paid],
          ].map(([title, rows]) =>
            rows.length ? (
              <section
                key={title}
                aria-label={title}
                className="overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft"
              >
                <h2 className="border-b border-stone-line/70 px-5 py-3 font-bold">{title}</h2>
                <ul className="divide-y divide-stone-line/60">
                  {rows.map((e) => (
                    <EarningRow key={e.id} e={e} />
                  ))}
                </ul>
              </section>
            ) : null,
          )}
        </div>
      )}
      <div className="mt-6">
        <PayoutsList
          query={payouts}
          page={page}
          onPage={(p) => setParams(p > 1 ? { page: String(p) } : {})}
          emptyText="تظهر هنا كل دفعة تصرفها لك الإدارة."
        />
      </div>
    </div>
  );
}
