import { Banknote, Loader2 } from 'lucide-react';
import { breakdownSections } from '@/utils/quoteBreakdown';
import { cn } from '@/utils/cn';
import { PriceBreakdown } from '@/components/common/PriceBreakdown';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Live price of the booking from the server quote (P4.4 ④, P4.5): every line, deposits
 * apart, the total, and the cash due at handover. While a new quote loads, the previous
 * figures stay, dimmed. Nothing is computed locally (R3).
 *
 * @param {{ quote: object | null | undefined, updating?: boolean, waitingFor?: string | null, compact?: boolean, className?: string }} props
 *   `waitingFor`: why there is no quote yet (e.g. «اختر الموعد»).
 */
export function OrderSummary({ quote, updating = false, waitingFor, compact = false, className }) {
  if (!quote) {
    return (
      <div
        className={cn(
          'rounded-card border border-stone-line/70 bg-white p-5 shadow-soft',
          className,
        )}
      >
        <h2 className="mb-3 font-bold">ملخص السعر</h2>
        {updating ? (
          <div className="space-y-3" role="status" aria-busy="true">
            <span className="sr-only">جارٍ حساب السعر…</span>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <p className="text-caption font-normal text-ink-muted">
            {waitingFor ?? 'يظهر السعر هنا حين تكتمل بيانات الحجز.'}
          </p>
        )}
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className={cn(
          'rounded-card border border-stone-line/70 bg-white p-5 shadow-soft',
          className,
        )}
        aria-busy={updating || undefined}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold">ملخص السعر</h2>
          {updating ? (
            <Loader2 aria-label="جارٍ تحديث السعر" className="h-4 w-4 animate-spin text-teal-700" />
          ) : null}
        </div>
        <dl
          className={cn(
            'mt-3 space-y-2 text-caption font-normal transition-opacity',
            updating && 'opacity-50',
          )}
        >
          {[
            ['الإيجار', quote.totals.rent],
            ['الودائع (تُسترد)', quote.totals.deposits],
            ['الحماية', quote.totals.protection],
            ['التوصيل والاستلام', quote.totals.delivery],
            ['أجر الفني', quote.totals.technician],
          ]
            .filter(([, v]) => v > 0)
            .map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-ink-muted">{label}</dt>
                <dd>
                  <PriceDisplay amount={value} size="sm" className="text-ink" />
                </dd>
              </div>
            ))}
        </dl>
        <div
          className={cn(
            'mt-4 rounded-control bg-teal-50 p-3 transition-opacity',
            updating && 'opacity-50',
          )}
        >
          <p className="flex items-center gap-1.5 text-caption text-teal-700">
            <Banknote aria-hidden="true" className="h-4 w-4" />
            نقداً عند التسليم
          </p>
          <PriceDisplay amount={quote.payableAtHandover} size="lg" className="text-ink" />
        </div>
      </div>
    );
  }

  return (
    <PriceBreakdown
      title="تفاصيل السعر"
      sections={breakdownSections(quote)}
      total={{ label: 'الإجمالي', amount: quote.totals.grandTotal }}
      payable={{
        label: 'المبلغ المطلوب نقداً عند التسليم',
        amount: quote.payableAtHandover,
        description: 'مقرّباً لأقرب 5 ليرات. لا دفع عبر الموقع.',
      }}
      stale={updating}
      className={cn('shadow-soft', className)}
    />
  );
}
