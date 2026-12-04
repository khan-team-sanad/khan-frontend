import { Banknote, Clock, ShieldCheck, Sun, Wallet } from 'lucide-react';
import { cn } from '@/utils/cn';
import { PriceDisplay } from '@/components/common/PriceDisplay';

/** One rate in the strip: plain text, no frame or tint, so it never reads as a choice. */
function Rate({ icon: Icon, label, amount }) {
  return (
    <div className="min-w-0 flex-1 px-0 py-1 sm:px-4 sm:first:ps-0 sm:last:pe-0">
      <dt className="flex items-center gap-1.5 text-caption text-ink-muted">
        <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-teal-700" />
        {label}
      </dt>
      <dd className="mt-1 min-w-0">
        <PriceDisplay amount={amount} size="md" className="text-ink sm:text-heading sm:font-bold" />
      </dd>
    </div>
  );
}

function FactRow({ icon: Icon, title, amount, children }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone text-teal-700"
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="font-bold">{title}</p>
          {amount !== undefined ? <PriceDisplay amount={amount} /> : null}
        </div>
        <p className="text-caption font-normal text-ink-muted">{children}</p>
      </div>
    </li>
  );
}

/**
 * Prices and money facts of a tool (G4), shown exactly as sent by the server (R3).
 * - Deposit: refunded on a sound return (C13, C23).
 * - Protection: optional, covers minor damage only, not refundable (C23, C63).
 * - Payment: cash, in full, at handover (C3).
 *
 * @param {{ hourlyPrice: number, dailyPrice: number, depositAmount?: number, protectionFee?: number | null, className?: string }} props
 *   Packages pass rates only (no deposit or protection at package level). A null protection fee
 *   means a percentage of the rent, priced in the quote (OQ-46).
 */
export function ToolPricing({ hourlyPrice, dailyPrice, depositAmount, protectionFee, className }) {
  return (
    <div className={cn('space-y-5', className)}>
      <div>
        <p className="font-bold">أسعار الإيجار</p>
        <dl className="mt-2 flex flex-col gap-3 rounded-control bg-stone/60 px-3 py-3 sm:flex-row sm:gap-0 sm:divide-x sm:px-4 sm:rtl:divide-x-reverse sm:divide-stone-line">
          <Rate icon={Clock} label="بالساعة" amount={hourlyPrice} />
          <Rate icon={Sun} label="باليوم" amount={dailyPrice} />
        </dl>
        <p className="mt-2 text-caption font-normal text-ink-muted">
          تختار الإيجار بالساعة أو باليوم عند إتمام الحجز.
        </p>
      </div>

      <ul className="space-y-4">
        {depositAmount !== undefined ? (
          <FactRow icon={Wallet} title="الوديعة" amount={depositAmount}>
            تُسترد عند الإرجاع السليم.
          </FactRow>
        ) : null}
        {protectionFee !== undefined ? (
          <FactRow
            icon={ShieldCheck}
            title="رسم الحماية (اختياري)"
            amount={protectionFee ?? undefined}
          >
            يغطي الضرر البسيط فقط، ولا يُسترد.{' '}
            {protectionFee === null
              ? 'يُحسب نسبةً من الإيجار، ويظهر مبلغه عند إتمام الحجز.'
              : 'تختاره عند إتمام الحجز.'}
          </FactRow>
        ) : null}
        <FactRow icon={Banknote} title="الدفع نقداً عند التسليم">
          تدفع المبلغ كاملاً نقداً حين تستلم الأداة، ولا دفع عبر الموقع.
        </FactRow>
      </ul>
    </div>
  );
}
