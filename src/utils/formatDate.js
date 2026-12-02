import { appConfig } from '@/config/appConfig';

/** Display presets. All use Asia/Damascus and western digits (R11, G10). */
const PRESETS = {
  date: { day: 'numeric', month: 'long', year: 'numeric' },
  day: { day: 'numeric' },
  dayMonth: { day: 'numeric', month: 'long' },
  month: { month: 'long' },
  dateShort: { day: 'numeric', month: 'numeric', year: 'numeric' },
  time: { hour: 'numeric', minute: '2-digit' },
  dateTime: { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' },
  weekdayDateTime: {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
  },
};

const formatters = new Map();

function formatterFor(preset) {
  if (!formatters.has(preset)) {
    const options = PRESETS[preset];
    if (!options) throw new Error(`Unknown date preset: ${preset}`);
    formatters.set(
      preset,
      new Intl.DateTimeFormat(appConfig.locale, { ...options, timeZone: appConfig.timeZone }),
    );
  }
  return formatters.get(preset);
}

/**
 * The only way to display a date in the app (R11).
 *
 * @param {string | number | Date | null | undefined} value ISO string, epoch ms or Date
 * @param {'date' | 'day' | 'dayMonth' | 'month' | 'dateShort' | 'time' | 'dateTime' | 'weekdayDateTime'} [preset]
 * @returns {string} formatted text, or "—" when missing/invalid
 */
export function formatDate(value, preset = 'dateTime') {
  if (value === null || value === undefined || value === '') return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return formatterFor(preset).format(date);
}
