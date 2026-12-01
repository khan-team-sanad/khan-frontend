import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT } from '@/store/cartStore';
import { buildCheckoutInput, missingForQuote, needsLocation } from './checkout';
import { breakdownSections } from './quoteBreakdown';

const items = [{ kind: 'TOOL', id: 1 }];
const draft = (patch = {}) => ({
  ...EMPTY_DRAFT,
  startTime: '2026-12-02T10:00:00+03:00',
  ...patch,
});
const loc = { lat: 33.52, lng: 36.27, addressText: '  المزرعة  ' };

describe('buildCheckoutInput (C50, C51, R3)', () => {
  it.each([
    ['PICKUP', 'SELF', false],
    ['DELIVERY', 'SELF', true],
    ['PICKUP', 'COLLECTION', true],
    ['DELIVERY', 'COLLECTION', true],
  ])('%s + %s → location %s', (deliveryMethod, returnMethod, withLocation) => {
    const d = draft({ deliveryMethod, returnMethod, location: loc });
    expect(needsLocation(d)).toBe(withLocation);
    const input = buildCheckoutInput(items, d);
    expect(input).toMatchObject({ deliveryMethod, returnMethod, rentalType: 'DAY', duration: 1 });
    if (withLocation)
      expect(input.location).toEqual({ lat: 33.52, lng: 36.27, addressText: 'المزرعة' });
    else expect(input).not.toHaveProperty('location');
  });

  it('returns null and names what is missing', () => {
    expect(buildCheckoutInput(items, draft({ startTime: null }))).toBeNull();
    expect(missingForQuote([], draft())).toEqual(['items']);
    expect(missingForQuote(items, draft({ deliveryMethod: 'DELIVERY' }))).toEqual([
      'location',
      'addressText',
    ]);
    expect(missingForQuote(items, draft({ duration: 0 }))).toEqual(['duration']);
  });

  it('strips any extra field from cart items (references only)', () => {
    expect(buildCheckoutInput([{ kind: 'TOOL', id: 1, price: 5 }], draft()).items).toEqual([
      { kind: 'TOOL', id: 1 },
    ]);
  });
});

describe('breakdownSections (R3: labels only, server amounts)', () => {
  const quote = {
    items: [
      {
        kind: 'TOOL',
        refId: 1,
        name: 'مثقب',
        available: true,
        rent: 240,
        deposit: 1000,
        protectionFee: 50,
      },
      {
        kind: 'TOOL',
        refId: 1,
        name: 'مثقب',
        available: true,
        fromPackageId: 1,
        rent: 0,
        deposit: 1000,
        protectionFee: 50,
      },
      {
        kind: 'TOOL',
        refId: 5,
        name: 'مفك',
        available: false,
        fromPackageId: 2,
        splitFromPackage: true,
        rent: 160,
        deposit: 600,
        protectionFee: 0,
      },
      {
        kind: 'TOOL',
        refId: 7,
        name: 'جلاخة',
        available: true,
        fromPackageId: 2,
        splitFromPackage: true,
        rent: 200,
        deposit: 800,
        protectionFee: 0,
      },
    ],
    packages: [
      { id: 1, name: 'رفوف', price: 350, split: false },
      { id: 2, name: 'معادن', price: 0, split: true },
    ],
    delivery: { distanceKm: 1.8, deliveryAmount: 3000, collectionAmount: 0 },
    technicianFee: null,
  };

  it('lists the intact package once, split tools at their own price, and skips unavailable lines', () => {
    const [rent, deposits, protection, services] = breakdownSections(quote);
    expect(rent.lines.map((l) => [l.label, l.amount])).toEqual([
      ['باقة رفوف', 350],
      ['مثقب', 240],
      ['جلاخة', 200],
    ]);
    expect(rent.lines[0].description).toBe('مثقب');
    expect(rent.lines[2].description).toBe('من باقة معادن، بسعرها المنفرد');
    expect(deposits.lines.map((l) => l.amount)).toEqual([1000, 1000, 800]);
    expect(protection.lines.map((l) => l.amount)).toEqual([50, 50]);
    expect(services.lines.map((l) => l.id)).toEqual(['delivery']);
  });
});
