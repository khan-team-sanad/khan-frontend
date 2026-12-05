import { Link } from 'react-router-dom';
import { ChevronLeft, Phone, Truck } from 'lucide-react';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { formatDate } from '@/utils/formatDate';
import { formatNumber } from '@/utils/formatPrice';
import { telLink } from '@/utils/contactLinks';
import { cn } from '@/utils/cn';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

const TONES = {
  teal: 'bg-teal-50 text-teal-700',
  danger: 'bg-status-dangerBg text-status-danger',
  orange: 'bg-orange/15 text-orange-700',
  ink: 'bg-ink text-white',
};

/** A count that jumps to its section (P6.1). `count` null: still loading; NaN: failed. */
export function StatTile({ icon: Icon, label, count, tone = 'teal', href }) {
  const loading = count === null || count === undefined;
  return (
    <a
      href={href}
      className="group flex items-center gap-3 rounded-card border border-stone-line/70 bg-white p-3 text-ink sm:gap-4 sm:p-4 no-underline shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift hover:no-underline motion-reduce:hover:translate-y-0"
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-control sm:h-12 sm:w-12',
          TONES[tone],
        )}
      >
        <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
      </span>
      <span className="min-w-0">
        {loading ? (
          <Skeleton className="mb-1 h-7 w-10" />
        ) : (
          <span className="ltr-nums block text-[28px] font-extrabold leading-8">
            {Number.isNaN(count) ? '—' : formatNumber(count)}
          </span>
        )}
        <span className="block text-caption leading-5 text-ink-muted">{label}</span>
      </span>
    </a>
  );
}

function EntryRow({ entry, timeField, timeLabel }) {
  const withDriver =
    entry.deliveryMethod === DELIVERY_METHOD.DELIVERY ||
    entry.returnMethod === RETURN_METHOD.COLLECTION;
  return (
    <li className="group relative flex items-center gap-3 px-4 py-3 transition hover:bg-stone/60">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={paths.adminBooking(entry.bookingId)}
            className="ltr-nums font-extrabold text-ink no-underline after:absolute after:inset-0 after:content-[''] hover:no-underline group-hover:text-teal-700"
          >
            {entry.code}
          </Link>
          <StatusBadge domain={STATUS_DOMAIN.BOOKING} value={entry.status} />
          {withDriver ? (
            <span
              className="inline-flex items-center gap-1 text-caption text-ink-muted"
              title="توصيل أو استلام"
            >
              <Truck aria-hidden="true" className="h-3.5 w-3.5" />
              سائق
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 truncate text-caption font-normal text-ink-muted">
          {entry.customerName ?? '—'}
          {entry[timeField]
            ? ` · ${timeLabel} ${formatDate(entry[timeField], 'weekdayDateTime')}`
            : null}
        </p>
        {entry.note ? <p className="mt-1 text-caption text-status-danger">{entry.note}</p> : null}
      </div>
      {entry.customerPhone ? (
        <a
          href={telLink(entry.customerPhone)}
          className="relative z-10 inline-flex h-9 items-center gap-1.5 rounded-full border border-stone-line bg-white px-3 text-caption text-teal-700 no-underline hover:border-teal-700 hover:no-underline"
          aria-label={`${entry.customerPhone}: اتصال بـ ${entry.customerName ?? 'الزبون'}`}
        >
          <Phone aria-hidden="true" className="h-3.5 w-3.5" />
          <bdi className="ltr-nums">{entry.customerPhone}</bdi>
        </a>
      ) : null}
      <ChevronLeft aria-hidden="true" className="h-4 w-4 text-ink-muted" />
    </li>
  );
}

/**
 * One section of today's board: a titled card listing bookings, with its empty line.
 * `entries` is undefined while loading; `error` shows a retry in the card itself.
 * @param {{ id: string, title: string, description?: string, icon: React.ComponentType, tone?: keyof TONES, entries?: object[], error?: any, onRetry?: () => void, timeField?: 'startTime' | 'endTime' | 'confirmedAt', timeLabel?: string, emptyText: string }} props
 */
export function DashboardSection({
  id,
  title,
  description,
  icon: Icon,
  tone = 'teal',
  entries,
  error,
  onRetry,
  timeField = 'startTime',
  timeLabel = 'يبدأ',
  emptyText,
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft"
    >
      <header className="flex items-center gap-3 border-b border-stone-line/70 px-4 py-3">
        <span
          aria-hidden="true"
          className={cn('flex h-9 w-9 items-center justify-center rounded-full', TONES[tone])}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${id}-title`} className="font-bold">
            {title}
            {entries ? (
              <span className="ltr-nums ms-2 rounded-full bg-stone px-2 py-0.5 text-caption text-ink-muted">
                {formatNumber(entries.length)}
              </span>
            ) : null}
          </h2>
          {description ? (
            <p className="text-caption font-normal text-ink-muted">{description}</p>
          ) : null}
        </div>
      </header>
      {error ? (
        <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
          <p className="text-caption text-status-danger">تعذّر تحميل هذا القسم.</p>
          <Button size="sm" variant="quiet" onClick={onRetry}>
            إعادة المحاولة
          </Button>
        </div>
      ) : !entries ? (
        <div role="status" aria-label={`جارٍ تحميل ${title}`} className="space-y-2 p-4">
          <Skeleton className="h-12 rounded-control" />
          <Skeleton className="h-12 rounded-control" />
        </div>
      ) : entries.length ? (
        <ul className="divide-y divide-stone-line/60">
          {entries.map((entry) => (
            <EntryRow
              key={`${id}-${entry.bookingId}`}
              entry={entry}
              timeField={timeField}
              timeLabel={timeLabel}
            />
          ))}
        </ul>
      ) : (
        <p className="px-4 py-6 text-center text-caption font-normal text-ink-muted">{emptyText}</p>
      )}
    </section>
  );
}
