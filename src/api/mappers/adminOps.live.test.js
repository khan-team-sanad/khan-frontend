import { describe, expect, it } from 'vitest';
import list from '../../../docs/reports/samples/admin/bookings-list.json';
import confirmed from '../../../docs/reports/samples/admin/booking-confirmed.json';
import cancelled from '../../../docs/reports/samples/admin/booking-cancelled.json';
import summary from '../../../docs/reports/samples/admin/payments-summary.json';
import emptyPaged from '../../../docs/reports/samples/admin/empty-paged.json';
import {
  mapAdminAssignments,
  mapAdminBooking,
  mapAdminBookingList,
  mapBalances,
  mapPaymentSummary,
} from './adminOps';

/**
 * Real admin responses read from the test backend on 2026-12-03 (read only; names and
 * phones replaced). The envelope is removed by the client, so `.data` is mapped here.
 */
describe('admin operations on live backend samples (OQ-55)', () => {
  it('maps the bookings list', () => {
    const page = mapAdminBookingList(list.data, { page: 1, pageSize: 3 });
    expect(page).toMatchObject({ total: 2, pageCount: 1 });
    expect(page.items[0]).toMatchObject({
      code: 'KH-000004',
      status: 'CONFIRMED',
      startTime: null,
      rentalTotal: 250,
      isOverdue: false,
      noShowCount: 0,
      customer: { fullName: 'زبون تجريبي', phone: '0900000000' },
    });
  });

  it('maps a CONFIRMED booking: amount due, unit, no inspection yet', () => {
    const b = mapAdminBooking(confirmed.data);
    expect(b.amountDueAtHandover).toBe(1250);
    expect(b.items[0]).toMatchObject({
      unitId: 3,
      unitCode: 'K-01',
      depositAmountAtBooking: 1000,
      handoverImageUrl: null,
      closed: false,
      lost: false,
    });
    expect(b.payments).toEqual([]);
  });

  it('maps a cancelled booking with its reason', () => {
    const b = mapAdminBooking(cancelled.data);
    expect(b).toMatchObject({ status: 'CANCELLED', cancelReason: 'CUSTOMER_REQUEST' });
  });

  it('maps empty lists, balances and the cash summary', () => {
    expect(mapAdminAssignments(emptyPaged.data).items).toEqual([]);
    expect(mapBalances([], 'technician')).toEqual([]);
    expect(mapPaymentSummary(summary.data)).toEqual({ cashIn: 0, cashOut: 0, net: 0, byType: [] });
  });

  it('reads the single inspection row of a line (C69)', () => {
    const data = structuredClone(confirmed.data);
    data.bookingItems[0].inspection = {
      handoverImageUrl: 'uploads/inspections/a.jpg',
      handoverNotes: 'خدش صغير',
      returnImageUrl: null,
      returnNotes: null,
    };
    const item = mapAdminBooking(data).items[0];
    expect(item.handoverImageUrl).toMatch(/uploads\/inspections\/a\.jpg$/);
    expect(item.handoverNotes).toBe('خدش صغير');
    expect(item.returnImageUrl).toBeNull();
  });
});

describe('date filters (live check 2026-12-03)', () => {
  it('a date-only «to» covers the whole Damascus day; «from» is left as is', async () => {
    const { withDayRange } = await import('@/services/admin.service');
    expect(withDayRange({ from: '2026-12-01', to: '2026-12-03' })).toEqual({
      from: '2026-12-01',
      to: '2026-12-03T23:59:59.999+03:00',
    });
    expect(withDayRange({ status: 'ACTIVE' })).toEqual({ status: 'ACTIVE' });
  });
});
