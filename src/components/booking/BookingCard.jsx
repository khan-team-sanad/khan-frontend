import { Link } from 'react-router-dom';
import { ChevronLeft, Clock } from 'lucide-react';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { paths } from '@/routes/routePaths';
import { formatDate } from '@/utils/formatDate';
import { formatDuration } from '@/utils/formatDuration';
import { cn } from '@/utils/cn';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Skeleton } from '@/components/ui/Skeleton';

/** When the booking runs: the rental window once handed over, otherwise its length. */
function scheduleText(b) {
  if (b.startTime) {
    return `${formatDate(b.startTime, 'weekdayDateTime')} إلى ${formatDate(b.endTime, 'weekdayDateTime')}`;
  }
  return `${formatDuration(b.duration, b.rentalType)} · يبدأ الوقت عند الاستلام`;
}

/**
 * A booking in «حجوزاتي», Figma «حجوزاتي» (2026-12-05). `featured` is the large card of the
 * «قيد التنفيذ الآن» section (teal frame, schedule on a grey strip, «عرض التفاصيل»);
 * otherwise the compact card of the confirmed and past lists. The whole card is one link.
 * The date tile shows the rental start once handed over, otherwise the confirmation day
 * (no start time before handover, khan-api Full). The total is the server's (R3).
 *
 * @param {{ booking: { id: any, code: string, status: string, rentalType: string, duration: number, startTime: string | null, endTime: string | null, createdAt: string | null, confirmedAt: string | null, itemCount: number, rentalTotal: number | null }, featured?: boolean }} props
 */
export function BookingCard({ booking, featured = false }) {
  const day = new Date(booking.startTime ?? booking.confirmedAt ?? booking.createdAt);
  return (
    <article
      className={cn(
        'group relative flex h-full flex-col gap-4 rounded-card bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift motion-reduce:hover:translate-y-0 sm:p-5',
        featured ? 'border-2 border-teal-700/70' : 'border border-stone-line/70',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-control',
            featured ? 'bg-teal-50 text-teal-700' : 'bg-stone text-ink',
          )}
        >
          <span className="text-[22px] font-extrabold leading-7">{formatDate(day, 'day')}</span>
          <span className="text-[11px] font-bold leading-4">{formatDate(day, 'month')}</span>
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="ltr-nums text-start font-extrabold tracking-wide">
            <Link
              to={paths.accountBooking(booking.id)}
              className="text-ink no-underline after:absolute after:inset-0 after:rounded-card after:content-[''] hover:no-underline group-hover:text-teal-700"
            >
              {booking.code}
            </Link>
          </h3>
          <p className="text-caption font-normal text-ink-muted">
            {formatDuration(booking.itemCount, 'TOOL')} · {RENTAL_TYPE.label(booking.rentalType)}
          </p>
        </div>
        <StatusBadge domain={STATUS_DOMAIN.BOOKING} value={booking.status} />
      </div>

      <p
        className={cn(
          'flex items-start gap-2 text-caption font-normal text-ink-muted',
          featured && 'rounded-control bg-stone px-3 py-2.5',
        )}
      >
        <Clock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{scheduleText(booking)}</span>
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-stone-line/70 pt-3">
        {typeof booking.rentalTotal === 'number' ? (
          <PriceDisplay
            amount={booking.rentalTotal}
            size={featured ? 'lg' : 'md'}
            className={cn('font-extrabold', featured ? 'text-teal-700' : 'text-ink')}
          />
        ) : (
          <span />
        )}
        <span
          aria-hidden="true"
          className="inline-flex items-center gap-1 text-caption text-ink-muted transition group-hover:text-teal-700"
        >
          {featured ? 'عرض التفاصيل' : null}
          <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1 motion-reduce:transform-none" />
        </span>
      </div>
    </article>
  );
}

export function BookingCardSkeleton({ featured = false }) {
  return (
    <div
      className={cn(
        'space-y-4 rounded-card bg-white p-5',
        featured ? 'border-2 border-stone-line' : 'border border-stone-line/70',
      )}
    >
      <div className="flex gap-3">
        <Skeleton className="h-14 w-14 rounded-control" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-36" />
        </div>
      </div>
      <Skeleton className="h-9 w-full rounded-control" />
      <Skeleton className="h-6 w-24" />
    </div>
  );
}
