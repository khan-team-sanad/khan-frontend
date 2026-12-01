import { appConfig } from '@/config/appConfig';

const numberFormat = new Intl.NumberFormat(appConfig.numberLocale, {
  maximumFractionDigits: 2,
  useGrouping: true,
});

/**
 * Formats an amount exactly as received from the server: western digits, thousands
 * separators and the currency label. Performs NO arithmetic and NO rounding (R3).
 *
 * @param {number | null | undefined} amount
 * @param {{ withCurrency?: boolean }} [options]
 * @returns {string} e.g. "1,000 ل.س", or "—" when the amount is missing
 */
export function formatPrice(amount, { withCurrency = true } = {}) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '—';
  const text = numberFormat.format(Number(amount));
  return withCurrency ? `${text} ${appConfig.currency.label}` : text;
}

/** Formats a plain number (counts, km, percentages) with western digits. */
export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return numberFormat.format(Number(value));
}
