import { describe, expect, it } from 'vitest';
import { telLink, toInternationalDigits, toWesternDigits, whatsappLink } from './contactLinks';
import { safeRedirect } from './safeRedirect';
import { storage } from './storage';
import { damascusToIso, isoToDamascusParts } from './dayjs';
import { cn } from './cn';

describe('contactLinks (C7)', () => {
  it('normalises Syrian numbers to international digits', () => {
    expect(toInternationalDigits('0912345678')).toBe('963912345678');
    expect(toInternationalDigits('+963 912 345 678')).toBe('963912345678');
    expect(toInternationalDigits('00963912345678')).toBe('963912345678');
    expect(toInternationalDigits('٠٩١٢٣٤٥٦٧٨')).toBe('963912345678');
    expect(toInternationalDigits('')).toBeNull();
  });

  it('builds tel: and wa.me links', () => {
    expect(telLink('0912345678')).toBe('tel:+963912345678');
    expect(whatsappLink('0912345678')).toBe('https://wa.me/963912345678');
    expect(whatsappLink('0912345678', 'مرحبا')).toBe(
      `https://wa.me/963912345678?text=${encodeURIComponent('مرحبا')}`,
    );
    expect(telLink(null)).toBeNull();
  });

  it('converts Arabic-Indic digits', () => {
    expect(toWesternDigits('٢٥')).toBe('25');
    expect(toWesternDigits('۲۵')).toBe('25');
  });
});

describe('safeRedirect', () => {
  it('keeps same-origin app paths', () => {
    expect(safeRedirect('/account/bookings')).toBe('/account/bookings');
    expect(safeRedirect('/checkout?step=2')).toBe('/checkout?step=2');
  });

  it.each([
    ['https://evil.example'],
    ['//evil.example'],
    ['/\\evil.example'],
    ['\\\\evil.example'],
    ['%2F%2Fevil.example'],
    ['/%5Cevil.example'],
    ['javascript:alert(1)'],
    ['/\tpath'],
    [''],
    [null],
  ])('rejects %s', (value) => {
    expect(safeRedirect(value, '/')).toBe('/');
  });
});

describe('storage', () => {
  it('stores JSON under the khan: prefix', () => {
    storage.set('x', { a: 1 });
    expect(localStorage.getItem('khan:x')).toBe('{"a":1}');
    expect(storage.get('x')).toEqual({ a: 1 });
    storage.remove('x');
    expect(storage.get('x', 'fallback')).toBe('fallback');
  });

  it('returns the fallback for corrupted values', () => {
    localStorage.setItem('khan:bad', '{not json');
    expect(storage.get('bad', 7)).toBe(7);
  });
});

describe('Damascus date conversion (§5.5)', () => {
  it('turns Damascus wall-clock input into ISO with offset', () => {
    expect(damascusToIso('2026-12-01', '10:00')).toBe('2026-12-01T10:00:00+03:00');
    expect(damascusToIso('2026-12-01', '')).toBeNull();
    expect(damascusToIso('bad', '10:00')).toBeNull();
  });

  it('splits an instant into Damascus parts', () => {
    expect(isoToDamascusParts('2026-12-01T07:00:00Z')).toEqual({
      date: '2026-12-01',
      time: '10:00',
    });
    expect(isoToDamascusParts('2026-12-01T22:15:00Z')).toEqual({
      date: '2026-12-02',
      time: '01:15',
    });
    expect(isoToDamascusParts(null)).toEqual({ date: '', time: '' });
  });
});

describe('cn', () => {
  it('joins truthy class names', () => {
    expect(cn('a', false, null, ['b', ['c']], undefined, 'd')).toBe('a b c d');
  });
});
