import { CalendarDays, PackageCheck, PenLine, Settings2, Truck } from 'lucide-react';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { formatDate } from '@/utils/formatDate';
import { formatDuration } from '@/utils/formatDuration';
import { needsLocation } from '@/utils/checkout';
import { ItemAvailabilityNotice, PackageSplitNotice } from './Notices';
import { OrderSummary } from './OrderSummary';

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
 * Step 4 (P4.4 ④): the quote exactly as the server sent it, the unavailable and split
 * notices, and a summary of every choice with a way back to edit it.
 *
 * @param {{
 *   draft: import('@/store/cartStore').BookingDraft,
 *   quote: object | null,
 *   updating: boolean,
 *   goTo: (step: number) => void,
 *   onRemove: (ref: { kind: string, id: any }) => void,
 * }} props
 */
export function ReviewStep({ draft, quote, updating, goTo, onRemove }) {
  const unavailable = quote?.items.filter((i) => !i.available) ?? [];
  const split = quote?.packages.filter((p) => p.split) ?? [];
  const packageName = (id) => quote?.packages.find((p) => String(p.id) === String(id))?.name;
  const available = quote?.items.filter((i) => i.available) ?? [];

  return (
    <div className="space-y-6">
      <ItemAvailabilityNotice
        items={unavailable}
        packageName={packageName}
        onRemove={onRemove}
        onChangeSchedule={() => goTo(0)}
      />
      <PackageSplitNotice packages={split} />

      <div className="grid gap-3 md:grid-cols-2">
        <SummaryBlock icon={CalendarDays} title="الموعد" onEdit={() => goTo(0)}>
          <p className="font-bold text-ink">
            {RENTAL_TYPE.label(draft.rentalType)} ·{' '}
            {formatDuration(draft.duration, draft.rentalType)}
          </p>
          {quote ? (
            <>
              <p>من {formatDate(quote.startTime, 'weekdayDateTime')}</p>
              <p>إلى {formatDate(quote.endTime, 'weekdayDateTime')}</p>
            </>
          ) : null}
        </SummaryBlock>
        <SummaryBlock icon={Truck} title="التسليم والإرجاع" onEdit={() => goTo(1)}>
          <p className="font-bold text-ink">
            {DELIVERY_METHOD.label(draft.deliveryMethod)} ·{' '}
            {RETURN_METHOD.label(draft.returnMethod)}
          </p>
          {needsLocation(draft) && draft.location?.addressText ? (
            <p>{draft.location.addressText}</p>
          ) : null}
        </SummaryBlock>
        <SummaryBlock icon={Settings2} title="الخيارات" onEdit={() => goTo(2)}>
          <p>الحماية: {draft.protectionSelected ? 'مختارة' : 'دون حماية'}</p>
          <p>الفني: {draft.technicianRequested ? 'مطلوب' : 'غير مطلوب'}</p>
        </SummaryBlock>
        <SummaryBlock icon={PackageCheck} title="الأدوات">
          <p>{available.map((i) => i.name).join('، ') || '—'}</p>
        </SummaryBlock>
      </div>

      <OrderSummary quote={quote} updating={updating} />
    </div>
  );
}
