import { RENTAL_TYPE } from '@/constants/rentalType';
import { formatDate } from './formatDate';
import { formatDuration } from './formatDuration';

/**
 * A booking's time as text. Before handover there is no start (OQ-47): the rental type and
 * duration are shown with «يبدأ عند التسليم». Labels only, no arithmetic (R3).
 * @param {{ startTime?: string | null, rentalType?: string | null, duration?: number | null }} b
 */
export function rentalScheduleText(b) {
  if (b.startTime) return formatDate(b.startTime, 'weekdayDateTime');
  const length =
    b.rentalType && b.duration
      ? `${RENTAL_TYPE.label(b.rentalType)} · ${formatDuration(b.duration, b.rentalType)} · `
      : '';
  return `${length}يبدأ عند التسليم`;
}
