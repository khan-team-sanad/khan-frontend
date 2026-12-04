import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Wallet, Wrench } from 'lucide-react';
import { useTechnicianPayouts, useTechnicianSummary } from '@/hooks/queries/useRoles';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { PayoutsList } from '@/components/common/PayoutsList';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

function Stat({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-3 rounded-card border border-stone-line/70 bg-white p-4 shadow-soft">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-teal-700"
      >
        <Icon className="h-5 w-5" />
      </span>
      <span>
        <span className="block text-caption text-ink-muted">{label}</span>
        <span className="block font-extrabold">{children}</span>
      </span>
    </div>
  );
}

const countText = (n) => (typeof n === 'number' ? <bdi className="ltr-nums">{n}</bdi> : '—');

/**
 * «مستحقاتي» (C64, G6): the technician's share of completed visits still unpaid, what was
 * paid, and the cash payouts received. All totals are the server's (R3).
 */
export default function TechnicianEarningsPage() {
  const [params, setParams] = useSearchParams();
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const summary = useTechnicianSummary();
  const payouts = useTechnicianPayouts(page);

  return (
    <div className="max-w-4xl">
      <AdminPageHeader
        title="مستحقاتي"
        subtitle="حصتك من أجر الزيارات التي نفّذتها، تصرفها الإدارة نقداً."
      />
      {summary.isPending ? (
        <Skeleton className="mb-6 h-32 rounded-card" />
      ) : summary.isError ? (
        <div className="mb-6">
          <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
        </div>
      ) : (
        <>
          <section className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-card bg-ink p-6 text-white shadow-lift">
            <span className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-700"
              >
                <Wallet className="h-6 w-6" />
              </span>
              <span>
                <span className="block text-caption text-teal-300">المستحق لم يُصرف</span>
                {typeof summary.data.pendingTotal === 'number' ? (
                  <PriceDisplay
                    amount={summary.data.pendingTotal}
                    size="lg"
                    className="text-white [&_span]:text-white/70"
                  />
                ) : (
                  <span className="text-heading">—</span>
                )}
              </span>
            </span>
            <span className="text-caption font-normal text-white/70">
              يُستحق الأجر حين تسجّل «تم التنفيذ».
            </span>
          </section>
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <Stat icon={Wallet} label="صُرف لك">
              {typeof summary.data.paidTotal === 'number' ? (
                <PriceDisplay amount={summary.data.paidTotal} className="text-ink" />
              ) : (
                '—'
              )}
            </Stat>
            <Stat icon={Wrench} label="زيارات مقبولة">
              {countText(summary.data.acceptedCount)}
            </Stat>
            <Stat icon={CheckCircle2} label="زيارات منفّذة">
              {countText(summary.data.completedCount)}
            </Stat>
          </div>
        </>
      )}
      <PayoutsList
        query={payouts}
        page={page}
        onPage={(p) => setParams(p > 1 ? { page: String(p) } : {})}
        emptyText="تظهر هنا كل دفعة تصرفها لك الإدارة."
      />
    </div>
  );
}
