import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, HandCoins, Wrench } from 'lucide-react';
import { TECHNICIAN_REQUEST_STATUS } from '@/constants/technicianRequestStatus';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { useAdminTechRequests } from '@/hooks/queries/useAdmin';
import { useTechPayout } from '@/hooks/mutations/useAdminMutations';
import { toast } from '@/store/uiStore';
import { formatDate } from '@/utils/formatDate';
import { cn } from '@/utils/cn';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';

const FILTERS = [
  { value: '', label: 'الكل' },
  ...TECHNICIAN_REQUEST_STATUS.values.map((v) => ({
    value: v,
    label: TECHNICIAN_REQUEST_STATUS.label(v),
  })),
];

/**
 * Technician requests (P6.10): filter by state, including the computed UNFULFILLED (C17,
 * shown in the danger colour), and record the payout of a COMPLETED visit (C64). The
 * amount is the server's (technicianFee × commission snapshot, rounded to 5).
 */
export default function AdminTechRequestsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const query = useAdminTechRequests({ status, page });
  const payout = useTechPayout();
  const [paying, setPaying] = useState(null);

  const confirmPayout = () =>
    payout.mutate(paying.id, {
      onSuccess: (payment) => {
        toast.success('سُجّل الصرف', `صُرف ${payment.amount} للفني.`);
        setPaying(null);
      },
    });

  return (
    <div>
      <AdminPageHeader title="طلبات الفني" subtitle="لا تعيين يدوي: أول فنّي يقبل الطلب يأخذه." />

      <div role="tablist" aria-label="حالة الطلب" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value || 'all'}
            type="button"
            role="tab"
            aria-selected={status === f.value}
            onClick={() => setParams(f.value ? { status: f.value } : {})}
            className={cn(
              'rounded-full border px-4 py-1.5 font-semibold transition',
              status === f.value
                ? 'border-teal-700 bg-teal-700 text-white'
                : 'border-stone-line bg-white hover:border-teal-300',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {query.isPending ? (
        <div role="status" aria-busy="true" className="space-y-2">
          <span className="sr-only">جارٍ التحميل…</span>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 rounded-control" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState
          title="تعذّر تحميل الطلبات"
          error={query.error}
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      ) : !query.data.items.length ? (
        <EmptyState
          icon={<Wrench className="h-9 w-9" />}
          title="لا طلبات"
          description={status ? 'لا طلبات بهذه الحالة.' : 'لم يُطلب فنّي في أي حجز بعد.'}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-card border border-stone-line/70 bg-white shadow-soft">
            <table className="w-full min-w-[960px] text-start">
              <thead className="bg-stone/70 text-caption text-ink-muted">
                <tr>
                  {[
                    'الحجز',
                    'بداية الحجز',
                    'الحالة',
                    'الفني',
                    'أجر الفني',
                    'النسبة',
                    'مستحق الفني',
                    '',
                  ].map((h, i) => (
                    <th key={i} scope="col" className="px-4 py-3 text-start font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-line/60">
                {query.data.items.map((r) => (
                  <tr
                    key={r.id}
                    className={cn(
                      r.status === TECHNICIAN_REQUEST_STATUS.UNFULFILLED && 'bg-status-dangerBg/30',
                    )}
                  >
                    <td className="px-4 py-3">
                      <Link
                        to={paths.adminBooking(r.bookingId)}
                        className="ltr-nums font-extrabold"
                      >
                        {r.bookingCode}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-caption font-normal">
                      {formatDate(r.startTime)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge domain={STATUS_DOMAIN.TECH_REQUEST} value={r.status} />
                    </td>
                    <td className="px-4 py-3">
                      {r.technician ? (
                        <>
                          <span className="block font-semibold">{r.technician.fullName}</span>
                          <span className="ltr-nums block text-caption font-normal text-ink-muted">
                            {r.technician.phone}
                          </span>
                        </>
                      ) : (
                        <span className="text-caption text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <PriceDisplay amount={r.technicianFee} size="sm" />
                    </td>
                    <td className="ltr-nums px-4 py-3 text-caption">
                      {r.commissionRateAtBooking}%
                    </td>
                    <td className="px-4 py-3">
                      {r.payoutAmount !== null && r.payoutAmount !== undefined ? (
                        <PriceDisplay
                          amount={r.payoutAmount}
                          size="sm"
                          className="font-bold text-ink"
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {r.status === TECHNICIAN_REQUEST_STATUS.COMPLETED ? (
                        r.paidOut ? (
                          <span className="inline-flex items-center gap-1 text-caption text-status-available">
                            <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                            صُرف
                          </span>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              payout.reset();
                              setPaying(r);
                            }}
                            startIcon={<HandCoins aria-hidden="true" className="h-4 w-4" />}
                          >
                            تسجيل الصرف
                          </Button>
                        )
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageCount={query.data.pageCount}
            onChange={(p) =>
              setParams({ ...(status ? { status } : {}), ...(p > 1 ? { page: String(p) } : {}) })
            }
            className="pt-6"
          />
        </>
      )}

      {paying ? (
        <ConfirmDialog
          open
          onClose={() => setPaying(null)}
          onConfirm={confirmPayout}
          title="تسجيل صرف مستحق الفني"
          description={`حجز ${paying.bookingCode} · ${paying.technician?.fullName ?? ''}`}
          confirmLabel="سلّمت المبلغ للفني"
          loading={payout.isPending}
          error={payout.error}
        >
          <div className="flex items-center justify-between rounded-control bg-teal-50 p-4">
            <span className="font-bold">المبلغ (من الخادم)</span>
            <PriceDisplay amount={paying.payoutAmount} size="lg" className="text-ink" />
          </div>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
