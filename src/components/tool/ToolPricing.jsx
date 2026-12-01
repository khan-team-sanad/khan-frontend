import { Banknote, Clock, ShieldCheck, Sun, Wallet } from 'lucide-react';
import { cn } from '@/utils/cn';
import { PriceDisplay } from '@/components/common/PriceDisplay';

function RateTile({ icon: Icon, label, amount, highlight }) {
  return (
    <div
      className={cn(
        'rounded-control border p-4',
        highlight ? 'border-teal-700/25 bg-teal-50' : 'border-stone-line bg-white',
      )}
    >
      <p className="flex items-center gap-1.5 text-caption text-ink-muted">
        <Icon aria-hidden="true" className="h-4 w-4 text-teal-700" />
        {label}
      </p>
      <PriceDisplay amount={amount} size="lg" className="mt-1 text-ink" />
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
 * @param {{ hourlyPrice: number, dailyPrice: number, depositAmount?: number, protectionFee?: number, className?: string }} props
 *   Packages pass rates only (no deposit or protection at package level).
 */
export function ToolPricing({ hourlyPrice, dailyPrice, depositAmount, protectionFee, className }) {
  return (
    <div className={cn('space-y-5', className)}>
      <div className="grid grid-cols-2 gap-3">
        <RateTile icon={Clock} label="سعر الساعة" amount={hourlyPrice} />
        <RateTile icon={Sun} label="سعر اليوم" amount={dailyPrice} highlight />
      </div>

      <ul className="space-y-4">
        {depositAmount !== undefined ? (
          <FactRow icon={Wallet} title="الوديعة" amount={depositAmount}>
            تُسترد عند الإرجاع السليم.
          </FactRow>
        ) : null}
        {protectionFee !== undefined ? (
          <FactRow icon={ShieldCheck} title="رسم الحماية (اختياري)" amount={protectionFee}>
            يغطي الضرر البسيط فقط، ولا يُسترد. تختاره عند إتمام الحجز.
          </FactRow>
        ) : null}
        <FactRow icon={Banknote} title="الدفع نقداً عند التسليم">
          تدفع المبلغ كاملاً نقداً حين تستلم الأداة، ولا دفع عبر الموقع.
        </FactRow>
      </ul>
    </div>
  );
}
