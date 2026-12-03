import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, HandCoins, RotateCcw, Wallet, Wrench } from 'lucide-react';
import { TECHNICIAN_REQUEST_STATUS } from '@/constants/technicianRequestStatus';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { useAdminAssignments, useTechnicianBalances } from '@/hooks/queries/useAdmin';
import { usePayTechnician, useReopenAssignment } from '@/hooks/mutations/useAdminMutations';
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
  // UNFULFILLED is not a backend state (C97 open): the four stored states only.
  ...TECHNICIAN_REQUEST_STATUS.values
    .filter((v) => v !== TECHNICIAN_REQUEST_STATUS.UNFULFILLED)
    .map((v) => ({ value: v, label: TECHNICIAN_REQUEST_STATUS.label(v) })),
];

/** What each technician is owed, as the server sums it, with «صرف الكل» (C64). */
function BalancesPanel({ onPay }) {
  const query = useTechnicianBalances();
  if (query.isPending) return <Skeleton className="mb-6 h-24 rounded-card" />;
  if (query.isError) {
    return (
      <div className="mb-6">
        <ErrorState
          title="تعذّر تحميل مستحقات الفنيين"
          error={query.error}
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  }
  const owed = query.data.filter((b) => b.pendingTotal);
  if (!owed.length) return null;
  return (
    <section
      aria-labelledby="balances-title"
      className="mb-6 rounded-card border border-stone-line/70 bg-white p-4 shadow-soft"
    >
      <h2 id="balances-title" className="mb-3 flex items-center gap-2 font-bold">
        <Wallet aria-hidden="true" className="h-5 w-5 text-teal-700" />
        مستحقات غير مصروفة
      </h2>
      <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {owed.map((b) => (
          <li
            key={b.userId}
            className="flex items-center justify-between gap-3 rounded-control bg-stone/60 px-4 py-3"
          >
            <span className="min-w-0">
              <span className="block truncate font-semibold">{b.fullName ?? '—'}</span>
              <span className="block text-caption font-normal text-ink-muted">
                {b.pendingCount ? `${b.pendingCount} زيارة · ` : ''}
                <PriceDisplay amount={b.pendingTotal} size="sm" className="font-bold text-ink" />
              </span>
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                onPay({ technicianId: b.userId, name: b.fullName, amount: b.pendingTotal })
              }
              startIcon={<HandCoins aria-hidden="true" className="h-4 w-4" />}
            >
              صرف الكل
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Technician assignments (P6.10) on /admin/technician-assignments: filter by state, record
 * a payout for one COMPLETED visit or a technician's whole balance (C64), and reopen an
 * accepted request the technician did not carry out. Amounts are the server's.
 */
export default function AdminTechRequestsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const query = useAdminAssignments({ status, page });
  const payout = usePayTechnician();
  const reopen = useReopenAssignment();
  const [paying, setPaying] = useState(null);
  const [reopening, setReopening] = useState(null);

  const confirmPayout = () =>
    payout.mutate(
      { technicianId: paying.technicianId, assignmentIds: paying.assignmentIds },
      {
        onSuccess: () => {
          toast.success('سُجّل الصرف', paying.name ?? undefined);
          setPaying(null);
        },
      },
    );
  const confirmReopen = () =>
    reopen.mutate(reopening.id, {
      onSuccess: () => {
        toast.success('أُعيد فتح الطلب', `حجز ${reopening.bookingCode}`);
        setReopening(null);
      },
    });
  const openPay = (p) => {
    payout.reset();
    setPaying(p);
  };

  return (
    <div>
      <AdminPageHeader title="طلبات الفني" subtitle="لا تعيين يدوي: أول فنّي يقبل الطلب يأخذه." />

      <BalancesPanel onPay={openPay} />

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
                    'تأكيد الحجز',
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
                  <tr key={r.id}>
                    <td className="px-4 py-3">
                      {r.bookingId ? (
                        <Link
                          to={paths.adminBooking(r.bookingId)}
                          className="ltr-nums font-extrabold"
                        >
                          {r.bookingCode}
                        </Link>
                      ) : (
                        <span className="ltr-nums font-extrabold">{r.bookingCode || '—'}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-caption font-normal">
                      {r.confirmedAt ? formatDate(r.confirmedAt) : '—'}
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
                      {typeof r.technicianFee === 'number' ? (
                        <PriceDisplay amount={r.technicianFee} size="sm" />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="ltr-nums px-4 py-3 text-caption">
                      {typeof r.commissionRateAtBooking === 'number'
                        ? `${r.commissionRateAtBooking}%`
                        : '—'}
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
                            disabled={!r.technician?.id}
                            onClick={() =>
                              openPay({
                                technicianId: r.technician.id,
                                assignmentIds: [r.id],
                                name: r.technician.fullName,
                                amount: r.payoutAmount,
                                bookingCode: r.bookingCode,
                              })
                            }
                            startIcon={<HandCoins aria-hidden="true" className="h-4 w-4" />}
                          >
                            تسجيل الصرف
                          </Button>
                        )
                      ) : r.status === TECHNICIAN_REQUEST_STATUS.ACCEPTED ? (
                        <Button
                          variant="quiet"
                          size="sm"
                          onClick={() => {
                            reopen.reset();
                            setReopening(r);
                          }}
                          startIcon={<RotateCcw aria-hidden="true" className="h-4 w-4" />}
                        >
                          إعادة فتح
                        </Button>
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
          description={
            paying.bookingCode
              ? `حجز ${paying.bookingCode} · ${paying.name ?? ''}`
              : `كل الزيارات المنفّذة غير المصروفة · ${paying.name ?? ''}`
          }
          confirmLabel="سلّمت المبلغ للفني"
          loading={payout.isPending}
          error={payout.error}
        >
          <div className="flex items-center justify-between rounded-control bg-teal-50 p-4">
            <span className="font-bold">المبلغ (من الخادم)</span>
            {typeof paying.amount === 'number' ? (
              <PriceDisplay amount={paying.amount} size="lg" className="text-ink" />
            ) : (
              <span>يحدده الخادم</span>
            )}
          </div>
        </ConfirmDialog>
      ) : null}

      {reopening ? (
        <ConfirmDialog
          open
          onClose={() => setReopening(null)}
          onConfirm={confirmReopen}
          title={`إعادة فتح طلب حجز ${reopening.bookingCode}؟`}
          description="يُسحب الطلب من الفني الحالي ويعود مفتوحاً ليقبله فنّي آخر."
          confirmLabel="إعادة الفتح"
          loading={reopen.isPending}
          error={reopen.error}
        />
      ) : null}
    </div>
  );
}
