import { describe, expect, it } from 'vitest';
import { createDb } from './db';
import { roundTo5, isMultipleOf5 } from './rules/money';
import { mockClock } from './devState';

describe('mock money rules (C32, C33)', () => {
  it.each([
    [27, 25],
    [252, 250],
    [31.25, 30],
    [28, 30],
    [25, 25],
    [0, 0],
  ])('roundTo5(%d) = %d', (input, expected) => {
    expect(roundTo5(input)).toBe(expected);
  });

  it('validates multiples of 5', () => {
    expect(isMultipleOf5(25)).toBe(true);
    expect(isMultipleOf5(27)).toBe(false);
    expect(isMultipleOf5(25.5)).toBe(false);
  });
});

describe('mock seed (§7.12)', () => {
  const db = createDb({ persist: false });
  const t = db.tables;

  it('has the three categories', () => {
    expect(t.categories.map((c) => c.name)).toEqual(['أدوات كهربائية', 'سلالم', 'تنظيف']);
  });

  it('has the drill with two company units and the test prices', () => {
    const drill = t.tools.find((x) => x.name === 'مثقب');
    expect(drill).toMatchObject({
      dailyPrice: 240,
      hourlyPrice: 15,
      depositAmount: 1000,
      protectionFee: 50,
    });
    const units = t.toolUnits.filter((u) => u.toolId === drill.id);
    expect(units).toHaveLength(2);
    expect(units.every((u) => u.ownerId === null)).toBe(true);
  });

  it("has Laila's circular saw at 40%", () => {
    const laila = t.users.find((u) => u.fullName === 'ليلى');
    expect(laila.role).toBe('OWNER');
    const saw = t.tools.find((x) => x.name === 'منشار دائري');
    expect(t.toolUnits.find((u) => u.toolId === saw.id)).toMatchObject({
      ownerId: laila.id,
      ownerCommissionRate: 40,
    });
  });

  it('has a ladder in MAINTENANCE with a future booking (C38) and a LOST pressure washer', () => {
    const ladder = t.tools.find((x) => x.name === 'سلم');
    const unit = t.toolUnits.find((u) => u.toolId === ladder.id);
    expect(unit.status).toBe('MAINTENANCE');
    const items = t.bookingItems.filter((i) => i.toolUnitId === unit.id);
    const future = items
      .map((i) => t.bookings.find((b) => b.id === i.bookingId))
      .filter((b) => b.status === 'CONFIRMED' && Date.parse(b.startTime) > mockClock.nowMs());
    expect(future).toHaveLength(1);
    const washer = t.tools.find((x) => x.name === 'غسالة ضغط');
    expect(t.toolUnits.find((u) => u.toolId === washer.id).status).toBe('LOST');
  });

  it('has the package "تركيب رفوف" with company tools only (C12)', () => {
    const pkg = t.packages.find((p) => p.name === 'تركيب رفوف');
    const toolIds = t.packageTools.filter((pt) => pt.packageId === pkg.id).map((pt) => pt.toolId);
    expect(toolIds).toContain(t.tools.find((x) => x.name === 'مثقب').id);
    expect(toolIds).toHaveLength(2);
    for (const id of toolIds) {
      expect(t.toolUnits.filter((u) => u.toolId === id).every((u) => u.ownerId === null)).toBe(
        true,
      );
    }
  });

  it('has the users of §7.12, Hadi with 2 no-shows and Wasim banned', () => {
    const byName = Object.fromEntries(t.users.map((u) => [u.fullName, u]));
    expect(byName['سامر'].role).toBe('CUSTOMER');
    expect(byName['خالد'].role).toBe('TECHNICIAN');
    expect(byName['مازن'].role).toBe('TECHNICIAN');
    expect(byName['وسيم'].isBanned).toBe(true);
    expect(t.users.filter((u) => u.role === 'ADMIN')).toHaveLength(1);
    const hadiNoShows = t.bookings.filter(
      (b) => b.customerId === byName['هادي'].id && b.status === 'NO_SHOW',
    );
    expect(hadiNoShows).toHaveLength(2);
  });

  it('has the settings of §7.12, under the backend keys', () => {
    const settings = Object.fromEntries(t.settings.map((s) => [s.key, s.value]));
    expect(settings).toEqual({
      PROTECTION_FEE_PERCENT: 10,
      TECHNICIAN_COMMISSION_PERCENT: 60,
      PRICE_PER_KM: 500,
      MINIMUM_DELIVERY_FEE: 3000,
    });
  });

  it('hides inactive tools behind isActive (P3 test data)', () => {
    expect(t.tools.some((x) => x.isActive === false)).toBe(true);
  });
});

describe('mock db', () => {
  it('inserts, updates and resets', () => {
    const db = createDb({ persist: false });
    const row = db.insert('categories', { name: 'حدائق', description: '' });
    expect(row.id).toBe(4);
    expect(db.update('categories', 4, { name: 'حديقة' }).name).toBe('حديقة');
    db.reset();
    expect(db.findById('categories', 4)).toBeNull();
  });

  it('rolls back a failed transaction (atomicity, C9)', () => {
    const db = createDb({ persist: false });
    expect(() =>
      db.transaction((tx) => {
        tx.update('toolUnits', 1, { status: 'RENTED' });
        throw new Error('conflict');
      }),
    ).toThrow('conflict');
    expect(db.findById('toolUnits', 1).status).toBe('AVAILABLE');
  });
});
