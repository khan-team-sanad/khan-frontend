/**
 * Arabic count phrases with correct number agreement and western digits.
 * 1 → singular, 2 → dual, 3–10 → plural, 11+ → singular accusative.
 */
const UNITS = {
  HOUR: { one: 'ساعة واحدة', two: 'ساعتان', few: 'ساعات', many: 'ساعة' },
  DAY: { one: 'يوم واحد', two: 'يومان', few: 'أيام', many: 'يوماً' },
  MINUTE: { one: 'دقيقة واحدة', two: 'دقيقتان', few: 'دقائق', many: 'دقيقة' },
  /** Not a duration, but the same agreement rules (package contents). */
  TOOL: { one: 'أداة واحدة', two: 'أداتان', few: 'أدوات', many: 'أداة' },
  BOOKING: { one: 'حجز واحد', two: 'حجزان', few: 'حجوزات', many: 'حجزاً' },
  ITEM: { one: 'عنصر واحد', two: 'عنصران', few: 'عناصر', many: 'عنصراً' },
  /** Accusative (after a verb): «أُجّرت مرتين». */
  TIMES: { one: 'مرة واحدة', two: 'مرتين', few: 'مرات', many: 'مرة' },
};

/**
 * @param {number} count non-negative integer
 * @param {'HOUR' | 'DAY' | 'MINUTE' | 'TOOL' | 'BOOKING' | 'ITEM' | 'TIMES'} unit
 */
export function formatDuration(count, unit) {
  const forms = UNITS[unit];
  if (!forms) throw new Error(`Unknown duration unit: ${unit}`);
  if (!Number.isInteger(count) || count < 0) return '—';
  if (count === 0) return `0 ${forms.few}`;
  if (count === 1) return forms.one;
  if (count === 2) return forms.two;
  if (count <= 10) return `${count} ${forms.few}`;
  return `${count} ${forms.many}`;
}

/**
 * Countdown clock text, e.g. 905000 ms → "15:05". Never negative.
 * @param {number} ms
 */
export function formatClock(ms) {
  const wholeSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(wholeSeconds / 60);
  const seconds = wholeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
