import { describe, expect, it } from 'vitest';
import { mapOwnerSummary, mapPayoutList, mapTechnicianSummary } from './roles';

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

  it('reads the live nested pending/paid.amount and completedJobs shape', () => {
    expect(
      mapTechnicianSummary({
        completedJobs: 2,
        pending: { count: 1, amount: 720 },
        paid: { count: 1, amount: 500 },
      }),
    ).toEqual({
      pendingTotal: 720,
      paidTotal: 500,
      acceptedCount: null,
      completedCount: 2,
    });
    expect(
      mapOwnerSummary({
        totalRentals: 4,
        totalEarned: 900,
        pending: { count: 2, amount: 300 },
        paid: { count: 2, amount: 600 },
      }),
    ).toEqual({ pendingTotal: 300, paidTotal: 600 });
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
