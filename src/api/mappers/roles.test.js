import { describe, expect, it } from 'vitest';
import { mapPayoutList, mapTechnicianSummary } from './roles';

describe('technician summary and payouts (OQ-56: shapes read leniently)', () => {
  it('reads totals and counts under the names it knows, "—" (null) otherwise', () => {
    expect(mapTechnicianSummary({ unpaidTotal: 600, totalPaid: 1200, completedCount: 3 })).toEqual({
      pendingTotal: 600,
      paidTotal: 1200,
      acceptedCount: null,
      completedCount: 3,
    });
    expect(mapTechnicianSummary(null).pendingTotal).toBeNull();
  });

  it('maps a paged or plain list of payouts, amounts untouched', () => {
    const row = {
      id: 7,
      amount: 1205,
      type: 'TECHNICIAN_PAYOUT',
      createdAt: '2026-12-01T10:00:00Z',
    };
    const paged = mapPayoutList(
      { items: [row], total: 1, totalPages: 1 },
      { page: 1, pageSize: 20 },
    );
    expect(paged.items).toEqual([
      { id: 7, amount: 1205, createdAt: '2026-12-01T10:00:00Z', notes: null },
    ]);
    expect(paged.pageCount).toBe(1);
    expect(mapPayoutList([row]).items).toHaveLength(1);
  });
});
