import { Banknote, Loader2 } from 'lucide-react';
import { PAYMENT_TYPE } from '@/constants/paymentType';
import { cn } from '@/utils/cn';
import { PriceDisplay } from '@/components/common/PriceDisplay';

/**
 * The cash movements the server will record (C21), exactly as previewed (R3). The admin
 * enters no amount anywhere (OQ-26, §2.4): every figure here is the server's.
 *
 * @param {{
 *   title: string,
 *   payments: { type: string, amount: number }[],
 *   totals: { label: string, amount: number, tone?: 'in' | 'out' }[],
 *   loading?: boolean,
 *   children?: React.ReactNode,
 *   className?: string,
 * }} props
 */
export function SettlementPreview({
  title,
  payments,
  totals,
  loading = false,
  children,
  className,
}) {
  return (
    <section
      aria-label={title}
      aria-busy={loading || undefined}
      className={cn(
        'overflow-hidden rounded-card border border-teal-700/25 bg-white shadow-soft',
        className,
      )}
    >
      <header className="flex items-center gap-2 border-b border-stone-line/70 bg-teal-50 px-5 py-3">
        <Banknote aria-hidden="true" className="h-5 w-5 text-teal-700" />
        <h3 className="font-bold">{title}</h3>
        {loading ? (
          <Loader2 aria-label="جارٍ الحساب" className="ms-auto h-4 w-4 animate-spin text-teal-700" />
        ) : null}
      </header>
      <div className={cn('transition-opacity', loading && 'opacity-50')}>
        {children}
        {payments.length ? (
          <dl className="divide-y divide-stone-line/60 px-5">
            {payments.map((p) => (
              <div key={p.type} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-caption font-normal text-ink-muted">
                  حركة «{PAYMENT_TYPE.label(p.type)}»
                </dt>
                <dd>
                  <PriceDisplay amount={p.amount} size="sm" className="font-bold text-ink" />
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="px-5 py-3 text-caption font-normal text-ink-muted">لا حركات نقدية.</p>
        )}
        <div className="space-y-2 border-t border-stone-line/70 bg-stone/50 px-5 py-4">
          {totals.map((t) => (
            <div key={t.label} className="flex items-center justify-between gap-3">
              <span className="font-bold">{t.label}</span>
              <PriceDisplay
                amount={t.amount}
                size="lg"
                className={t.tone === 'out' ? 'text-status-available' : 'text-ink'}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
