import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { m } from 'framer-motion';
import { Banknote, CalendarDays, Check, Copy, MapPin, Truck } from 'lucide-react';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { paths } from '@/routes/routePaths';
import { useBooking } from '@/hooks/queries/useBookings';
import { formatDate } from '@/utils/formatDate';
import { formatDuration } from '@/utils/formatDuration';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Button } from '@/components/ui/Button';
import { Countdown } from '@/components/ui/Countdown';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700"
      >
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-caption text-ink-muted">{label}</p>
        <div className="font-bold">{children}</div>
      </div>
    </div>
  );
}

function CopyCode({ code }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable: the code is visible anyway */
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption text-teal-700 transition hover:bg-teal-50"
    >
      {copied ? (
        <Check aria-hidden="true" className="h-4 w-4" />
      ) : (
        <Copy aria-hidden="true" className="h-4 w-4" />
      )}
      {copied ? 'نُسخ' : 'نسخ الرمز'}
    </button>
  );
}

/**
 * «تم تأكيد حجزك» (P4.9, C20): the booking code, the schedule, the cash due at handover
 * and the cancellation countdown from the server's `cancellableUntil` (C39, R12).
 */
export default function BookingConfirmedPage() {
  const { id } = useParams();
  const query = useBooking(id);

  if (query.isPending) {
    return (
      <div className="container-page max-w-2xl py-12" role="status" aria-busy="true">
        <span className="sr-only">جارٍ تحميل الحجز…</span>
        <Skeleton className="mx-auto h-20 w-20 rounded-full" />
        <Skeleton className="mx-auto mt-6 h-10 w-2/3" />
        <Skeleton className="mt-8 h-64 w-full rounded-card" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="container-page max-w-2xl py-12">
        <ErrorState
          title="تعذّر تحميل الحجز"
          error={query.error}
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  }

  const b = query.data;
  const withDelivery = b.deliveryMethod === DELIVERY_METHOD.DELIVERY;

  return (
    <div className="relative overflow-hidden">
      <span
        aria-hidden="true"
        className="bg-diamonds pointer-events-none absolute inset-x-0 top-0 h-80 text-teal/[0.08]"
      />
      <div className="container-page relative max-w-2xl py-10 sm:py-14">
        <div className="text-center">
          <m.span
            aria-hidden="true"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-teal-700 text-white shadow-lift ring-8 ring-teal-50"
          >
            {/* The tick draws itself once the circle has landed. */}
            <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor">
              <m.path
                d="M20 6 9 17l-5-5"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.25, duration: 0.45, ease: 'easeOut' }}
              />
            </svg>
          </m.span>
          <h1 className="mt-6 text-display">تم تأكيد حجزك</h1>
          <p className="mt-2 text-ink-muted">حجزك مؤكَّد الآن، ولا ينتظر أي موافقة.</p>
        </div>

        <m.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="mt-8 overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-lift"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-stone-line bg-stone/60 px-6 py-5">
            <div>
              <p className="text-caption text-ink-muted">رمز الحجز</p>
              <p className="ltr-nums text-[28px] font-extrabold leading-9 tracking-wider">
                {b.code}
              </p>
            </div>
            <CopyCode code={b.code} />
          </div>

          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <Fact icon={CalendarDays} label="الإيجار">
              <span className="block">
                {RENTAL_TYPE.label(b.rentalType)} · {formatDuration(b.duration, b.rentalType)}
              </span>
              <span className="block text-caption font-normal text-ink-muted">
                {b.startTime
                  ? `من ${formatDate(b.startTime, 'weekdayDateTime')}`
                  : 'يبدأ الوقت عند التسليم.'}
              </span>
            </Fact>
            <Fact icon={withDelivery ? Truck : MapPin} label="التسليم والإرجاع">
              <span className="block">{DELIVERY_METHOD.label(b.deliveryMethod)}</span>
              <span className="block text-caption font-normal text-ink-muted">
                {withDelivery ? b.delivery?.addressText : 'من مقر الشركة'}
                {' · '}
                {RETURN_METHOD.label(b.returnMethod)}
              </span>
            </Fact>
          </div>

          <div className="mx-6 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-control bg-teal-50 p-4">
            <span className="flex items-center gap-2 font-bold">
              <Banknote aria-hidden="true" className="h-5 w-5 text-teal-700" />
              إجمالي الإيجار
            </span>
            <PriceDisplay amount={b.rentalTotal} size="lg" className="text-ink" />
          </div>

          {b.canCancel && b.cancellableUntil ? (
            <div className="border-t border-stone-line/70 px-6 py-4">
              <Countdown
                until={b.cancellableUntil}
                from={b.confirmedAt ?? b.createdAt}
                label="يمكنك إلغاء الحجز من «حجوزاتي» خلال"
                expiredText="انتهت مهلة الإلغاء الذاتي. للإلغاء تواصل مع الإدارة."
                onExpire={() => query.refetch()}
              />
            </div>
          ) : null}
        </m.div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button to={paths.accountBooking(b.id)} variant="secondary" size="lg">
            تفاصيل الحجز
          </Button>
          <Button to={paths.tools} variant="quiet" size="lg">
            متابعة التصفح
          </Button>
        </div>
      </div>
    </div>
  );
}
