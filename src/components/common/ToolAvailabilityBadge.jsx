import { STATUS_DOMAIN, statusStyle } from '@/constants/statusStyles';
import { TOOL_AVAILABILITY } from '@/constants/toolAvailability';
import { useServerClock } from '@/hooks/ui/useServerClock';
import { formatDate } from '@/utils/formatDate';
import { Badge } from '@/components/ui/Badge';

/**
 * «When it frees up», short enough for a card: the time if it is today (Damascus),
 * otherwise the day and month. Display only; the time itself comes from the server.
 */
export function availableAtText(availableAt, nowMs) {
  if (!availableAt) return null;
  const sameDay = formatDate(availableAt, 'date') === formatDate(nowMs, 'date');
  return sameDay
    ? `تتوفر الساعة ${formatDate(availableAt, 'time')}`
    : `تتوفر ${formatDate(availableAt, 'dayMonth')}`;
}

/**
 * The tool's status now, as sent by the server (OQ-37). Renders nothing when the server
 * sends no status. Always a word, never colour alone (§4.2).
 *
 * @param {{ availability: import('@/api/mappers/catalog').ToolAvailability | null, className?: string }} props
 */
export function ToolAvailabilityBadge({ availability, className }) {
  const { now } = useServerClock();
  if (!availability) return null;
  const { label, tone } = statusStyle(STATUS_DOMAIN.AVAILABILITY, availability.status);
  const when =
    availability.status === TOOL_AVAILABILITY.RENTED
      ? availableAtText(availability.availableAt, now())
      : null;
  return (
    <Badge
      tone={tone}
      className={className}
      title={availability.availableAt ? formatDate(availability.availableAt) : undefined}
    >
      {when ? `${label} · ${when}` : label}
    </Badge>
  );
}
