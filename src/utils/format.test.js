import { describe, expect, it } from 'vitest';
import { formatNumber, formatPrice } from './formatPrice';
import { formatDate } from './formatDate';
import { formatClock, formatDuration } from './formatDuration';

const ARABIC_INDIC = /[٠-٩۰-۹]/;

describe('formatPrice', () => {
  it('uses western digits, thousands separators and the currency label', () => {
    expect(formatPrice(1000)).toBe('1,000 ل.س');
    expect(formatPrice(1250000)).toBe('1,250,000 ل.س');
    expect(formatPrice(0)).toBe('0 ل.س');
  });

  it('shows the value exactly as given, without rounding to 5 (R3)', () => {
    expect(formatPrice(27)).toBe('27 ل.س');
    expect(formatPrice(31.25)).toBe('31.25 ل.س');
  });

  it('can omit the currency', () => {
    expect(formatPrice(2500, { withCurrency: false })).toBe('2,500');
  });

  it('renders a dash for missing values', () => {
    expect(formatPrice(null)).toBe('—');
    expect(formatPrice(undefined)).toBe('—');
    expect(formatPrice(Number.NaN)).toBe('—');
  });

  it('formats plain numbers', () => {
    expect(formatNumber(12345)).toBe('12,345');
    expect(formatNumber(null)).toBe('—');
  });
});

describe('formatDate', () => {
  // 07:00 UTC is 10:00 in Damascus (UTC+3 all year since 2022).
  const instant = '2026-11-30T07:00:00Z';

  it('displays in Asia/Damascus regardless of the machine time zone (R11)', () => {
    expect(formatDate(instant, 'time')).toMatch(/10:00/);
    expect(formatDate('2026-11-30T22:30:00Z', 'date')).toMatch(/1/); // next day in Damascus
    // ICU inserts RIGHT-TO-LEFT MARKs (U+200F) around separators in Arabic; they are display-only.
    expect(formatDate('2026-11-30T22:30:00Z', 'dateShort').replace(/‏/g, '')).toBe('1/12/2026');
  });

  it('uses western digits and Syrian month names', () => {
    const text = formatDate(instant, 'date');
    expect(text).not.toMatch(ARABIC_INDIC);
    expect(text).toContain('2026');
    expect(text).toContain('تشرين الثاني');
  });

  it('accepts Date and epoch values and rejects invalid input', () => {
    expect(formatDate(new Date(instant), 'time')).toBe(formatDate(instant, 'time'));
    expect(formatDate(Date.parse(instant), 'time')).toBe(formatDate(instant, 'time'));
    expect(formatDate('not a date')).toBe('—');
    expect(formatDate(null)).toBe('—');
  });

  it('throws on an unknown preset', () => {
    expect(() => formatDate(instant, 'nope')).toThrow(/Unknown date preset/);
  });
});

describe('formatDuration', () => {
  it.each([
    [1, 'HOUR', 'ساعة واحدة'],
    [2, 'HOUR', 'ساعتان'],
    [3, 'HOUR', '3 ساعات'],
    [10, 'HOUR', '10 ساعات'],
    [11, 'HOUR', '11 ساعة'],
    [1, 'DAY', 'يوم واحد'],
    [2, 'DAY', 'يومان'],
    [5, 'DAY', '5 أيام'],
    [14, 'DAY', '14 يوماً'],
    [15, 'MINUTE', '15 دقيقة'],
  ])('%i %s → %s', (count, unit, expected) => {
    expect(formatDuration(count, unit)).toBe(expected);
  });

  it('rejects non-integers', () => {
    expect(formatDuration(1.5, 'DAY')).toBe('—');
    expect(formatDuration(-1, 'DAY')).toBe('—');
  });

  it('formats a countdown clock', () => {
    expect(formatClock(15 * 60_000)).toBe('15:00');
    expect(formatClock(905_000)).toBe('15:05');
    expect(formatClock(59_001)).toBe('01:00');
    expect(formatClock(-5)).toBe('00:00');
  });
});
