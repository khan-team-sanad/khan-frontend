import { PriceDisplay } from '@/components/common/PriceDisplay';
import { cn } from '@/utils/cn';

function Line({ label, children, muted = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <dt className={cn('text-caption', muted ? 'font-normal text-ink-muted' : 'text-ink')}>
        {label}
      </dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}

/**
 * The server cart's summary (khan-api Full), every figure as sent (R3): the rates for the
 * whole cart, the deposits, delivery, the protection percentage and the technician's fee.
 * The total for the chosen duration is the server's too, once the booking is confirmed
 * (the backend team is asked to add it to the cart).
 *
 * @param {{ summary: import('@/api/mappers/cart').Cart['summary'], protectionSelected?: boolean, technicianRequested?: boolean, className?: string }} props
 */
export function CartSummary({ summary, protectionSelected, technicianRequested, className }) {
  return (
    <dl className={cn('divide-y divide-stone-line/60', className)}>
      <Line label="الإيجار لليوم">
        <PriceDisplay amount={summary.perDay} animateChange className="text-ink" />
      </Line>
      <Line label="الإيجار للساعة">
        <PriceDisplay amount={summary.perHour} animateChange className="text-ink" />
      </Line>
      <Line label="الودائع (تُسترد عند الإرجاع السليم)">
        <PriceDisplay amount={summary.depositTotal} animateChange className="text-ink" />
      </Line>
      <Line label="التوصيل والاستلام">
        {summary.deliveryTotal ? (
          <PriceDisplay amount={summary.deliveryTotal} animateChange className="text-ink" />
        ) : (
          <span className="text-caption font-normal text-ink-muted">بلا رسوم</span>
        )}
      </Line>
      {typeof protectionSelected === 'boolean' ? (
        <Line label="الحماية" muted={!protectionSelected}>
          <span className="text-caption">
            {protectionSelected ? `${summary.protectionPercent ?? '—'}٪ من الإيجار` : 'بلا حماية'}
          </span>
        </Line>
      ) : null}
      {typeof technicianRequested === 'boolean' ? (
        <Line label="أجر الفني" muted={!technicianRequested}>
          {technicianRequested && typeof summary.technicianFee === 'number' ? (
            <PriceDisplay amount={summary.technicianFee} animateChange className="text-ink" />
          ) : (
            <span className="text-caption">بلا فنّي</span>
          )}
        </Line>
      ) : null}
    </dl>
  );
}
