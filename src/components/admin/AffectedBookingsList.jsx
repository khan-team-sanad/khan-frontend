import { Link } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { formatDate } from '@/utils/formatDate';
import { telLink } from '@/utils/contactLinks';
import { StatusBadge } from '@/components/common/StatusBadge';

/**
 * Future bookings affected by a unit going to MAINTENANCE or LOST (C28, C38, OQ-23), each
 * linking to its booking. Nothing is cancelled automatically: the admin decides.
 * @param {{ bookings: { bookingId: any, code: string, status: string, startTime: string, customerName: string|null, customerPhone: string }[] }} props
 */
export function AffectedBookingsList({ bookings }) {
  if (!bookings.length) {
    return (
      <p className="text-caption font-normal text-ink-muted">لا حجوزات قادمة على هذه القطعة.</p>
    );
  }
  return (
    <ul className="divide-y divide-stone-line/60 rounded-card border border-stone-line/70">
      {bookings.map((b) => (
        <li key={b.bookingId} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <Link to={paths.adminBooking(b.bookingId)} className="ltr-nums font-extrabold">
            {b.code}
          </Link>
          <StatusBadge domain={STATUS_DOMAIN.BOOKING} value={b.status} />
          <span className="flex-1 text-caption font-normal text-ink-muted">
            {b.customerName ?? '—'} · يبدأ {formatDate(b.startTime, 'weekdayDateTime')}
          </span>
          <a
            href={telLink(b.customerPhone)}
            className="inline-flex items-center gap-1 text-caption no-underline"
          >
            <Phone aria-hidden="true" className="h-3.5 w-3.5" />
            <bdi className="ltr-nums">{b.customerPhone}</bdi>
          </a>
        </li>
      ))}
    </ul>
  );
}
