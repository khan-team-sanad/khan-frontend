import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as schemas from '@/schemas/api';

/**
 * Keeps docs/api-contract.md and src/schemas/api/ in sync (P1.15): every JSON block preceded by
 * <!-- schema: name --> must parse with that schema.
 */
// Vitest runs from the repository root; jsdom's import.meta.url is not a file URL.
const doc = readFileSync(resolve(process.cwd(), 'docs/api-contract.md'), 'utf8');
const BLOCK = /<!-- schema: (\w+) -->\s*```json\r?\n([\s\S]*?)```/g;
const examples = [...doc.matchAll(BLOCK)].map((m, index) => ({ name: m[1], json: m[2], index }));

describe('api-contract.md examples', () => {
  it('has annotated examples', () => {
    expect(examples.length).toBeGreaterThan(40);
  });

  it.each(examples.map((e) => [`#${e.index + 1} ${e.name}`, e]))(
    '%s matches its schema',
    (_label, example) => {
      const schema = schemas[example.name];
      expect(schema, `unknown schema "${example.name}"`).toBeDefined();
      const data = JSON.parse(example.json);
      const result = schema.safeParse(data);
      expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true);
    },
  );
});

describe('contract guards', () => {
  it('rejects an open technician request that leaks customer phone or address (G7)', () => {
    const base = {
      id: 9,
      bookingCode: 'KH-1042',
      startTime: '2026-12-05T10:00:00+03:00',
      endTime: '2026-12-07T10:00:00+03:00',
      tools: [{ id: 1, name: 'مثقب' }],
      technicianFee: 4000,
    };
    expect(schemas.openRequestSchema.safeParse(base).success).toBe(true);
    expect(
      schemas.openRequestSchema.safeParse({ ...base, customerPhone: '0911111111' }).success,
    ).toBe(false);
    expect(schemas.openRequestSchema.safeParse({ ...base, address: 'المزرعة' }).success).toBe(
      false,
    );
  });

  it('requires a location with DELIVERY or COLLECTION (C51)', () => {
    const input = {
      items: [{ kind: 'TOOL', id: 1 }],
      rentalType: 'HOUR',
      startTime: '2026-12-05T10:00:00+03:00',
      duration: 3,
      deliveryMethod: 'PICKUP',
      returnMethod: 'COLLECTION',
      protectionSelected: false,
      technicianRequested: false,
    };
    expect(schemas.checkoutInputSchema.safeParse(input).success).toBe(false);
    expect(schemas.checkoutInputSchema.safeParse({ ...input, returnMethod: 'SELF' }).success).toBe(
      true,
    );
  });

  it('rejects cash amounts that are not multiples of 5 (C32, C33)', () => {
    expect(schemas.cashAmountSchema.safeParse(25).success).toBe(true);
    expect(schemas.cashAmountSchema.safeParse(27).success).toBe(false);
    expect(
      schemas.settingsBodySchema.safeParse({
        technicianCommissionRate: 101,
        pricePerKm: 500,
        minimumDeliveryFee: 3000,
      }).success,
    ).toBe(false);
    expect(
      schemas.settingsBodySchema.safeParse({
        technicianCommissionRate: 60,
        pricePerKm: 27,
        minimumDeliveryFee: 3000,
      }).success,
    ).toBe(false);
  });

  it('confirms handover and return instead of sending amounts (OQ-26)', () => {
    const handover = { items: [{ bookingItemId: 1, imageId: 2 }] };
    expect(schemas.handoverBodySchema.safeParse(handover).success).toBe(false);
    expect(
      schemas.handoverBodySchema.safeParse({ ...handover, confirmCashReceived: true }).success,
    ).toBe(true);
  });

  it('requires timestamps with a time zone (§6.1)', () => {
    expect(schemas.isoDateTime.safeParse('2026-12-05T10:00:00+03:00').success).toBe(true);
    expect(schemas.isoDateTime.safeParse('2026-12-05T10:00:00Z').success).toBe(true);
    expect(schemas.isoDateTime.safeParse('2026-12-05 10:00').success).toBe(false);
  });
});
