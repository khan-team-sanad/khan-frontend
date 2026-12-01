import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { appConfig } from '@/config/appConfig';

dayjs.extend(utc);
dayjs.extend(timezone);

/** dayjs configured for Asia/Damascus. Use for date arithmetic and input conversion, never for display (use formatDate). */
export { dayjs };

export const APP_TZ = appConfig.timeZone;

/**
 * Converts wall-clock date + time typed in Damascus into an ISO string with offset.
 * @param {string} date "YYYY-MM-DD"
 * @param {string} time "HH:mm"
 * @returns {string | null} e.g. "2026-12-01T10:00:00+03:00"
 */
export function damascusToIso(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || !/^\d{2}:\d{2}$/.test(time ?? '')) return null;
  const value = dayjs.tz(`${date} ${time}`, 'YYYY-MM-DD HH:mm', APP_TZ);
  return value.isValid() ? value.format() : null;
}

/**
 * Splits an instant into Damascus wall-clock parts for date/time inputs.
 * @param {string | number | Date | null | undefined} value
 * @returns {{ date: string, time: string }}
 */
export function isoToDamascusParts(value) {
  if (value === null || value === undefined || value === '') return { date: '', time: '' };
  const d = dayjs(value);
  if (!d.isValid()) return { date: '', time: '' };
  const local = d.tz(APP_TZ);
  return { date: local.format('YYYY-MM-DD'), time: local.format('HH:mm') };
}
