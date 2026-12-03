import { describe, expect, it } from 'vitest';
import { createDb } from './db';
import { createSeed } from './fixtures/seed';
import { HOUR_MS, toolAvailabilityNow } from './rules/booking';
import { MOCK_ENV } from './mockEnv';

const NOW = Date.UTC(2026, 11, 1, 9, 0); // 12:00 Damascus

function seededDb() {
  return createDb({ persist: false, tables: createSeed(NOW) });
}

/** Adds a booking that locks `unitId` over [start, end). */
function lock(db, { unitId, toolId, start, end, status = 'CONFIRMED' }) {
  const t = db.tables;
  const bookingId = Math.max(...t.bookings.map((b) => b.id)) + 1;
  t.bookings.push({
    id: bookingId,
    status,
    startTime: new Date(start).toISOString(),
    endTime: new Date(end).toISOString(),
  });
  t.bookingItems.push({
    id: Math.max(...t.bookingItems.map((b) => b.id)) + 1,
    bookingId,
    toolId,
    toolUnitId: unitId,
  });
}

describe('tool status now (mock backend, OQ-37)', () => {
  it('a free unit makes the tool available now', () => {
    expect(toolAvailabilityNow(seededDb(), 1, NOW)).toEqual({
      status: 'AVAILABLE',
      availableAt: null,
    });
  });

  it('no bookable unit (maintenance or lost) makes it unavailable (C38)', () => {
    const db = seededDb();
    expect(toolAvailabilityNow(db, 3, NOW).status).toBe('UNAVAILABLE');
    expect(toolAvailabilityNow(db, 4, NOW).status).toBe('UNAVAILABLE');
  });

  it('all units busy: rented, free at the earliest end plus the buffer (C34)', () => {
    const db = seededDb();
    const buffer = MOCK_ENV.bufferHours * HOUR_MS;
    lock(db, { unitId: 1, toolId: 1, start: NOW - HOUR_MS, end: NOW + 3 * HOUR_MS });
    lock(db, { unitId: 2, toolId: 1, start: NOW + 30 * 60_000, end: NOW + 2 * HOUR_MS });
    expect(toolAvailabilityNow(db, 1, NOW)).toEqual({
      status: 'RENTED',
      availableAt: new Date(NOW + 2 * HOUR_MS + buffer).toISOString(),
    });
  });

  it('a booking that starts soon blocks now, because of the buffer', () => {
    const db = seededDb();
    lock(db, { unitId: 1, toolId: 1, start: NOW + 2 * HOUR_MS, end: NOW + 5 * HOUR_MS });
    lock(db, { unitId: 2, toolId: 1, start: NOW + 2 * HOUR_MS, end: NOW + 5 * HOUR_MS });
    expect(toolAvailabilityNow(db, 1, NOW).status).toBe('RENTED');
  });

  it('a unit out on an overdue booking has no known free time', () => {
    const db = seededDb();
    const t = db.tables;
    for (const u of t.toolUnits.filter((x) => x.toolId === 1)) {
      u.status = 'RENTED';
      lock(db, {
        unitId: u.id,
        toolId: 1,
        start: NOW - 5 * HOUR_MS,
        end: NOW - HOUR_MS,
        status: 'ACTIVE',
      });
    }
    expect(toolAvailabilityNow(db, 1, NOW)).toEqual({ status: 'RENTED', availableAt: null });
  });
});
