import { Link } from 'react-router-dom';
import { CalendarDays, ChevronLeft, Package } from 'lucide-react';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { paths } from '@/routes/routePaths';
import { formatDate } from '@/utils/formatDate';
import { formatDuration } from '@/utils/formatDuration';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * A booking in «حجوزاتي» (P5.1): code, status, schedule, size and cash due.
 * The date tile shows the rental start once the tools are handed over, otherwise the day
 * the booking was confirmed (there is no start time at booking, khan-api Full).
 *
 * @param {{ booking: { id: any, code: string, status: string, rentalType: string, duration: number, startTime: string | null, endTime: string | null, createdAt: string | null, confirmedAt: string | null, itemCount: number, rentalTotal: number | null } }} props
 */
export function BookingCard({ booking }) {
  const start = new Date(booking.startTime ?? booking.confirmedAt ?? booking.createdAt);
  return (
    <Link
      to={paths.accountBooking(booking.id)}
      className="group flex items-stretch gap-4 rounded-card border border-stone-line/70 bg-white p-4 text-ink no-underline shadow-soft transition hover:-translate-y-0.5 hover:border-teal-300 hover:no-underline hover:shadow-lift motion-reduce:hover:translate-y-0 sm:p-5"
    >
      <span
        aria-hidden="true"
        className="arch-soft flex w-16 shrink-0 flex-col items-center justify-end bg-teal-50 pb-2 pt-4 text-teal-700"
      >
        <span className="text-[26px] font-extrabold leading-8">{formatDate(start, 'day')}</span>
        <span className="text-[11px] font-bold leading-4">{formatDate(start, 'month')}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="ltr-nums font-extrabold tracking-wide">{booking.code}</span>
          <StatusBadge domain={STATUS_DOMAIN.BOOKING} value={booking.status} />
        </span>
        <span className="flex items-center gap-1.5 text-caption font-normal text-ink-muted">
          <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {booking.startTime
              ? `${formatDate(booking.startTime, 'weekdayDateTime')} إلى ${formatDate(booking.endTime, 'weekdayDateTime')}`
              : `${formatDuration(booking.duration, booking.rentalType)} · يبدأ الوقت عند التسليم`}
          </span>
        </span>
        <span className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-caption font-normal text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <Package aria-hidden="true" className="h-4 w-4" />
            {formatDuration(booking.itemCount, 'TOOL')} · {RENTAL_TYPE.label(booking.rentalType)}
          </span>
          {typeof booking.rentalTotal === 'number' ? (
            <PriceDisplay amount={booking.rentalTotal} size="sm" className="font-bold text-ink" />
          ) : null}
        </span>
      </span>
      <ChevronLeft
        aria-hidden="true"
        className="h-5 w-5 shrink-0 self-center text-ink-muted transition-transform group-hover:-translate-x-1 group-hover:text-teal-700"
      />
    </Link>
  );
}

export function BookingCardSkeleton() {
  return (
    <div className="flex gap-4 rounded-card border border-stone-line/70 bg-white p-5">
      <Skeleton className="h-20 w-16 rounded-control" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    </div>
  );
}
