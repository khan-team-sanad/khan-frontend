import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Receipt, Scale } from 'lucide-react';
import { PAYMENT_TYPE } from '@/constants/paymentType';
import { paths } from '@/routes/routePaths';
import { usePaymentSummary, usePayments } from '@/hooks/queries/useAdminManage';
import { formatDate } from '@/utils/formatDate';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, FilterBar, filterControl } from '@/components/admin/DataTable';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';

/** Money leaving the cash box. Display grouping only, not arithmetic. */
const OUTGOING = new Set(['DEPOSIT_REFUND', 'TECHNICIAN_PAYOUT', 'OWNER_PAYOUT']);

function SummaryCard({ icon: Icon, label, amount, tone }) {
  return (
    <div className="flex items-center gap-4 rounded-card border border-stone-line/70 bg-white p-4 shadow-soft">
      <span
        aria-hidden="true"
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-control ${tone}`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-caption text-ink-muted">{label}</span>
        {typeof amount === 'number' ? (
          <PriceDisplay amount={amount} size="lg" className="text-ink" />
        ) : (
          <span className="text-heading">—</span>
        )}
      </span>
    </div>
  );
}

/** GET /payments/summary for the same period: in, out, net and per type (the server's sums). */
function PaymentSummary({ from, to }) {
  const query = usePaymentSummary({ from: from || undefined, to: to || undefined });
  if (query.isPending) {
    return (
      <div className="mb-5 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-20 rounded-card" />
        ))}
      </div>
    );
  }
  if (query.isError) return null;
  const s = query.data;
  return (
    <section aria-label="ملخص الصندوق" className="mb-5 space-y-3">
      <div className="grid gap-4 md:grid-cols-3">
        <SummaryCard
          icon={ArrowDownLeft}
          label="دخل الصندوق"
          amount={s.cashIn}
          tone="bg-status-availableBg text-status-available"
        />
        <SummaryCard
          icon={ArrowUpRight}
          label="خرج من الصندوق"
          amount={s.cashOut}
          tone="bg-status-dangerBg text-status-danger"
        />
        <SummaryCard icon={Scale} label="الصافي" amount={s.net} tone="bg-ink text-white" />
      </div>
      {s.byType.length ? (
        <ul className="flex flex-wrap gap-2">
          {s.byType.map((t) => (
            <li
              key={t.type}
              className="inline-flex items-center gap-2 rounded-full border border-stone-line bg-white px-3 py-1 text-caption"
            >
              {PAYMENT_TYPE.label(t.type) ?? t.type}
              {typeof t.amount === 'number' ? (
                <PriceDisplay amount={t.amount} size="sm" className="font-bold text-ink" />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/**
 * Cash ledger (P7.8, C21): every movement with its type, amount, booking, recipient (OQ-29),
 * admin and time, filtered by type and period, under the server's summary of the same period
 * (in, out, net). No totals are computed here (R3).
 */
export default function AdminPaymentsPage() {
  const [params, setParams] = useSearchParams();
  const type = params.get('type') ?? '';
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const query = usePayments({ type, from, to, page });
  const set = (key, value) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      next.delete('page');
      return next;
    });

  return (
    <div>
      <AdminPageHeader title="سجل الدفعات" subtitle="كل حركة نقدية مع منفّذها ووقتها." />
      <FilterBar>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">النوع</span>
          <select
            value={type}
            onChange={(e) => set('type', e.target.value)}
            className={filterControl}
          >
            <option value="">كل الأنواع</option>
            {PAYMENT_TYPE.values.map((t) => (
              <option key={t} value={t}>
                {PAYMENT_TYPE.label(t)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">من تاريخ</span>
          <input
            type="date"
            dir="ltr"
            value={from}
            onChange={(e) => set('from', e.target.value)}
            className={filterControl}
          />
        </label>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">إلى تاريخ</span>
          <input
            type="date"
            dir="ltr"
            value={to}
            onChange={(e) => set('to', e.target.value)}
            className={filterControl}
          />
        </label>
      </FilterBar>
      <PaymentSummary from={from} to={to} />
      <DataTable
        query={query}
        rows={query.data?.items}
        caption="سجل الدفعات"
        empty={{ icon: <Receipt className="h-9 w-9" />, title: 'لا حركات مطابقة' }}
        columns={[
          {
            key: 'date',
            header: 'الوقت',
            cell: (p) => (
              <span className="text-caption font-normal">{formatDate(p.createdAt)}</span>
            ),
          },
          {
            key: 'type',
            header: 'النوع',
            cell: (p) => (
              <Badge
                tone={OUTGOING.has(p.type) ? 'rented' : 'neutral'}
                icon={
                  OUTGOING.has(p.type) ? (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                  )
                }
              >
                {PAYMENT_TYPE.label(p.type)}
              </Badge>
            ),
          },
          {
            key: 'amount',
            header: 'المبلغ',
            cell: (p) => (
              <PriceDisplay amount={p.amount} size="sm" className="font-bold text-ink" />
            ),
          },
          {
            key: 'booking',
            header: 'الحجز',
            cell: (p) =>
              p.bookingId ? (
                <Link to={paths.adminBooking(p.bookingId)} className="ltr-nums font-semibold">
                  {p.bookingCode}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            key: 'recipient',
            header: 'المستفيد',
            cell: (p) => <span className="text-caption">{p.recipientName ?? '—'}</span>,
          },
          {
            key: 'admin',
            header: 'المنفّذ',
            cell: (p) => (
              <span className="text-caption text-ink-muted">{p.createdByAdminName ?? '—'}</span>
            ),
          },
        ]}
      />
      {query.data ? (
        <Pagination
          page={page}
          pageCount={query.data.pageCount}
          onChange={(p) =>
            setParams((prev) => {
              const n = new URLSearchParams(prev);
              if (p > 1) n.set('page', String(p));
              else n.delete('page');
              return n;
            })
          }
          className="pt-6"
        />
      ) : null}
    </div>
  );
}
