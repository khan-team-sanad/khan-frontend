import { CalendarDays, PackageCheck, PenLine, Settings2, Truck } from 'lucide-react';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { formatDuration } from '@/utils/formatDuration';
import { needsLocation } from '@/utils/checkout';
import { CartSummary } from '@/components/cart/CartSummary';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { CartChangedNotice } from './Notices';

function SummaryBlock({ icon: Icon, title, onEdit, children }) {
  return (
    <div className="flex gap-3 rounded-card border border-stone-line/70 bg-white p-4">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700"
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold">{title}</h3>
          {onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1 text-caption text-teal-700 hover:underline"
            >
              <PenLine aria-hidden="true" className="h-3.5 w-3.5" />
              تعديل
              <span className="sr-only">{title}</span>
            </button>
          ) : null}
        </div>
        <div className="mt-1 text-caption font-normal text-ink-muted">{children}</div>
      </div>
    </div>
  );
}

/**
 * Review (khan-api Full): every choice with a way back, the cart's lines, and the server's
 * figures as sent (R3). The rate and the duration are shown side by side; the total for
 * them is the server's, shown once the booking is confirmed (`rentalTotal`).
 *
 * @param {{
 *   draft: import('@/store/cartStore').BookingDraft,
 *   cart: import('@/api/mappers/cart').Cart,
 *   conflict?: object | null,
 *   goTo: (step: number) => void,
 * }} props
 */
export function ReviewStep({ draft, cart, conflict, goTo }) {
  const hourly = draft.rentalType === RENTAL_TYPE.HOUR;
  const names = [...cart.packages.map((p) => `باقة ${p.name}`), ...cart.tools.map((t) => t.name)];

  return (
    <div className="space-y-6">
      <CartChangedNotice conflict={conflict} />

      <div className="grid gap-3 md:grid-cols-2">
        <SummaryBlock icon={Truck} title="التسليم والإرجاع" onEdit={() => goTo(0)}>
          <p className="font-bold text-ink">
            {DELIVERY_METHOD.label(draft.deliveryMethod)} ·{' '}
            {RETURN_METHOD.label(draft.returnMethod)}
          </p>
          {needsLocation(draft) && draft.location?.addressText ? (
            <p>{draft.location.addressText}</p>
          ) : null}
        </SummaryBlock>
        <SummaryBlock icon={CalendarDays} title="الإيجار" onEdit={() => goTo(1)}>
          <p className="font-bold text-ink">
            {RENTAL_TYPE.label(draft.rentalType)} ·{' '}
            {formatDuration(draft.duration, draft.rentalType)}
          </p>
          <p>يبدأ الوقت عند التسليم.</p>
        </SummaryBlock>
        <SummaryBlock icon={Settings2} title="الخيارات" onEdit={() => goTo(1)}>
          <p>الحماية: {draft.protectionSelected ? 'مختارة' : 'دون حماية'}</p>
          <p>الفني: {draft.technicianRequested ? 'مطلوب' : 'غير مطلوب'}</p>
        </SummaryBlock>
        <SummaryBlock icon={PackageCheck} title="الأدوات">
          <p>{names.join('، ') || '—'}</p>
        </SummaryBlock>
      </div>

      <section className="rounded-card border border-stone-line/70 bg-white p-5">
        <h3 className="mb-2 font-bold">المبالغ</h3>
        <p className="mb-3 flex flex-wrap items-baseline gap-x-2 rounded-control bg-stone/60 px-3 py-2 text-caption text-ink">
          سعر الإيجار
          <PriceDisplay
            amount={hourly ? cart.summary.perHour : cart.summary.perDay}
            unit={hourly ? '/ الساعة' : '/ اليوم'}
            className="text-ink"
          />
          · المدة {formatDuration(draft.duration, draft.rentalType)}
        </p>
        <CartSummary
          summary={cart.summary}
          showRates={false}
          protectionSelected={draft.protectionSelected}
          technicianRequested={draft.technicianRequested}
        />
        <p className="mt-3 text-caption font-normal text-ink-muted">
          نحسب الإجمالي على الخادم عند التأكيد ونعرضه لك مباشرة. تدفعه نقداً عند التسليم.
        </p>
      </section>
    </div>
  );
}
