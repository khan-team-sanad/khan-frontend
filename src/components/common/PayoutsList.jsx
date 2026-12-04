import { HandCoins } from 'lucide-react';
import { formatDate } from '@/utils/formatDate';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Cash payouts the admin handed over (technician or owner), as the server lists them.
 * Each row is one payout: its date and amount, untouched (R3).
 *
 * @param {{ query: any, page: number, onPage: (page: number) => void, emptyText: string }} props
 */
export function PayoutsList({ query, page, onPage, emptyText }) {
  return (
    <section
      aria-labelledby="payouts-title"
      className="overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft"
    >
      <h2 id="payouts-title" className="border-b border-stone-line/70 px-5 py-3 font-bold">
        الدفعات المستلمة
      </h2>
      {query.isPending ? (
        <div className="space-y-2 p-5">
          <Skeleton className="h-12 rounded-control" />
          <Skeleton className="h-12 rounded-control" />
        </div>
      ) : query.isError ? (
        <div className="p-5">
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </div>
      ) : !query.data.items.length ? (
        <EmptyState
          icon={<HandCoins className="h-9 w-9" />}
          title="لا دفعات بعد"
          description={emptyText}
        />
      ) : (
        <>
          <ul className="divide-y divide-stone-line/60">
            {query.data.items.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-status-availableBg text-status-available"
                >
                  <HandCoins className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">دفعة نقدية</span>
                  <span className="block text-caption font-normal text-ink-muted">
                    {p.createdAt ? formatDate(p.createdAt, 'dateTime') : '—'}
                    {p.notes ? ` · ${p.notes}` : ''}
                  </span>
                </span>
                <PriceDisplay amount={p.amount} className="text-ink" />
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            pageCount={query.data.pageCount}
            onChange={onPage}
            className="px-5 pb-5 pt-4"
          />
        </>
      )}
    </section>
  );
}
