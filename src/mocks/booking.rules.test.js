import { describe, expect, it } from 'vitest';
import { createDb } from './db';
import { createSeed } from './fixtures/seed';
import {
  HOUR_MS,
  buildQuote,
  depositRefundFor,
  endTimeMs,
  haversineKm,
  lateFeeFor,
  overlapsWithBuffer,
  technicianRequestStatus,
  validateCheckout,
} from './rules/booking';
import { roundTo5 } from './rules/money';

const NOW = Date.UTC(2026, 11, 1, 6, 0);
const START = Date.UTC(2026, 11, 2, 7, 0);
const freshDb = () => createDb({ persist: false, tables: createSeed(NOW) });
const input = (patch = {}) => ({
  items: [{ kind: 'TOOL', id: 1 }],
  rentalType: 'DAY',
  startTime: new Date(START).toISOString(),
  duration: 1,
  deliveryMethod: 'PICKUP',
  returnMethod: 'SELF',
  protectionSelected: false,
  technicianRequested: false,
  ...patch,
});

describe('mock booking rules (requirements §2, §4)', () => {
  it('end time from start, type and duration', () => {
    expect(endTimeMs(START, 'DAY', 2) - START).toBe(48 * HOUR_MS);
    expect(endTimeMs(START, 'HOUR', 3) - START).toBe(3 * HOUR_MS);
  });

  it('C34: overlap includes the 2-hour buffer on both sides', () => {
    const s = 10 * HOUR_MS;
    const e = 12 * HOUR_MS;
    expect(overlapsWithBuffer(s, e, 13 * HOUR_MS, 15 * HOUR_MS)).toBe(true); // 1 h gap
    expect(overlapsWithBuffer(s, e, 14 * HOUR_MS, 15 * HOUR_MS)).toBe(false); // 2 h gap
    expect(overlapsWithBuffer(s, e, 7 * HOUR_MS, 9 * HOUR_MS)).toBe(true);
    expect(overlapsWithBuffer(s, e, 6 * HOUR_MS, 8 * HOUR_MS)).toBe(false);
  });

  it('§2.5: late fee examples with daily 240', () => {
    const end = 0;
    const min = 60_000;
    expect(lateFeeFor(end, 10 * min, 240)).toBe(0);
    expect(lateFeeFor(end, 20 * min, 240)).toBe(10);
    expect(lateFeeFor(end, 80 * min, 240)).toBe(20);
    expect(lateFeeFor(end, 24 * 60 * min, 240)).toBe(240);
  });

  it('C13, C23: deposit refund by damage and protection', () => {
    expect(depositRefundFor('NONE', 0, 1000)).toBe(1000);
    expect(depositRefundFor('MINOR', 50, 1000)).toBe(1000);
    expect(depositRefundFor('MINOR', 0, 1000)).toBe(0);
    expect(depositRefundFor('MAJOR', 50, 1000)).toBe(0);
  });

  it('C32: cash rounds to the nearest 5', () => {
    expect([27, 252, 31.25, 33.33, 1244].map(roundTo5)).toEqual([25, 250, 30, 35, 1245]);
  });

  it('C46: Haversine distance', () => {
    expect(haversineKm({ lat: 33.5102, lng: 36.2913 }, { lat: 33.5102, lng: 36.2913 })).toBe(0);
    expect(haversineKm({ lat: 33.5, lng: 36.3 }, { lat: 33.6, lng: 36.3 })).toBeCloseTo(11.12, 1);
  });

  it('C17: OPEN past the booking start is UNFULFILLED (computed)', () => {
    const booking = { startTime: new Date(START).toISOString() };
    expect(technicianRequestStatus({ status: 'OPEN' }, booking, START - 1)).toBe('OPEN');
    expect(technicianRequestStatus({ status: 'OPEN' }, booking, START)).toBe('UNFULFILLED');
    expect(technicianRequestStatus({ status: 'ACCEPTED' }, booking, START + 1)).toBe('ACCEPTED');
  });
});

describe('quote building (C11, C14, C15, C24, C47, OQ-10)', () => {
  it('a package: one price, tools at 0 rent, deposits and protection per tool', () => {
    const db = freshDb();
    const { quote } = buildQuote(
      db,
      input({ items: [{ kind: 'PACKAGE', id: 1 }], protectionSelected: true }),
    );
    expect(quote.packages).toEqual([{ id: 1, name: 'تركيب رفوف', price: 350, split: false }]);
    expect(quote.items.map((i) => [i.name, i.rent, i.deposit, i.protectionFee])).toEqual([
      ['مثقب', 0, 1000, 50],
      ['مفك كهربائي', 0, 600, 30],
    ]);
    expect(quote.totals).toMatchObject({
      rent: 350,
      deposits: 1600,
      protection: 80,
      grandTotal: 2030,
    });
  });

  it('the same tool twice needs two units; a third copy is unavailable', () => {
    const db = freshDb();
    const items = [
      { kind: 'TOOL', id: 1 },
      { kind: 'PACKAGE', id: 1 },
      { kind: 'PACKAGE', id: 3 },
    ];
    const { quote } = buildQuote(db, input({ items }));
    // Drill has 2 units: the tool and package 1 take them; package 3 is split (C14).
    expect(quote.packages.find((p) => p.id === 3)).toMatchObject({ split: true, price: 0 });
    const drillInPkg3 = quote.items.find((i) => i.fromPackageId === 3 && i.refId === 1);
    expect(drillInPkg3).toMatchObject({ available: false, splitFromPackage: true });
    const grinder = quote.items.find((i) => i.refId === 7);
    expect(grinder).toMatchObject({ available: true, rent: 200, splitFromPackage: true });
  });

  it('delivery and collection: max(minimum, km × pricePerKm) each (C47)', () => {
    const db = freshDb();
    const near = buildQuote(
      db,
      input({
        deliveryMethod: 'DELIVERY',
        returnMethod: 'COLLECTION',
        location: { lat: 33.52, lng: 36.276, addressText: 'x' },
      }),
    ).quote;
    expect(near.delivery).toMatchObject({ deliveryAmount: 3000, collectionAmount: 3000 });
    const far = buildQuote(
      db,
      input({
        deliveryMethod: 'DELIVERY',
        location: { lat: 33.6, lng: 36.2913, addressText: 'x' },
      }),
    ).quote;
    expect(far.delivery.distanceKm).toBe(10);
    expect(far.delivery).toMatchObject({ deliveryAmount: 5000, collectionAmount: 0 });
  });

  it('technician fee is the sum of the tools’ fees (OQ-10)', () => {
    const db = freshDb();
    const { quote } = buildQuote(
      db,
      input({ items: [{ kind: 'PACKAGE', id: 1 }], technicianRequested: true }),
    );
    expect(quote.technicianFee).toBe(1500 + 1000);
  });

  it('a unit in MAINTENANCE or LOST takes no booking (C38)', () => {
    const db = freshDb();
    const { quote } = buildQuote(
      db,
      input({
        items: [
          { kind: 'TOOL', id: 3 },
          { kind: 'TOOL', id: 4 },
        ],
      }),
    );
    expect(quote.items.map((i) => i.available)).toEqual([false, false]);
    expect(quote.totals.grandTotal).toBe(0);
  });
});

describe('checkout validation', () => {
  const db = freshDb();
  it.each([
    [{ startTime: new Date(NOW - 1000).toISOString() }, 'INVALID_SCHEDULE'],
    [{ startTime: new Date(NOW + 61 * 24 * HOUR_MS).toISOString() }, 'INVALID_SCHEDULE'],
    [{ duration: 31 }, 'INVALID_SCHEDULE'],
    [{ rentalType: 'HOUR', duration: 24 }, 'INVALID_SCHEDULE'],
    [{ duration: 0 }, 'INVALID_SCHEDULE'],
    [{ deliveryMethod: 'DELIVERY' }, 'LOCATION_REQUIRED'],
    [
      { returnMethod: 'COLLECTION', location: { lat: 1, lng: 1, addressText: ' ' } },
      'LOCATION_REQUIRED',
    ],
    [{ items: [{ kind: 'TOOL', id: 6 }] }, 'VALIDATION_ERROR'],
    [{ items: [] }, 'VALIDATION_ERROR'],
  ])('%j → %s', (patch, code) => {
    expect(validateCheckout(db, input(patch), NOW).code).toBe(code);
  });

  it('accepts a valid input', () => {
    expect(validateCheckout(db, input(), NOW)).toBeNull();
  });
});
