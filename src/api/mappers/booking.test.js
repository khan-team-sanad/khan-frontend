import { describe, expect, it } from 'vitest';
import { mapBooking, mapBookingList, mapQuote } from './booking';

const totals = {
  rent: 240,
  deposits: 1000,
  protection: 0,
  delivery: 0,
  technician: 0,
  grandTotal: 1240,
};
const booking = {
  id: 1,
  code: 'KH-1001',
  status: 'CANCELLED',
  rentalType: 'DAY',
  startTime: '2026-12-02T10:00:00+03:00',
  endTime: '2026-12-03T10:00:00+03:00',
  deliveryMethod: 'PICKUP',
  returnMethod: 'SELF',
  items: [
    {
      id: 1,
      toolId: 1,
      toolName: 'مثقب',
      priceAtBooking: 240,
      depositAmountAtBooking: 1000,
      protectionFeeAtBooking: 0,
    },
  ],
  packages: [],
  totals,
  payableAtHandover: 1240,
  canCancel: false,
  cancelReason: 'NO_SHOW',
  createdAt: '2026-12-01T10:00:00+03:00',
};

describe('booking mappers (R2, OQ-05)', () => {
  it('normalises CANCELLED + NO_SHOW to the NO_SHOW state', () => {
    expect(mapBooking(booking).status).toBe('NO_SHOW');
    expect(mapBooking({ ...booking, cancelReason: 'CUSTOMER_REQUEST' }).status).toBe('CANCELLED');
  });

  it('fills optional fields with null', () => {
    const b = mapBooking({ ...booking, status: 'CONFIRMED', cancelReason: null });
    expect(b).toMatchObject({ delivery: null, technicianRequest: null, cancelledAt: null });
    expect(b.items[0]).toMatchObject({ lateFee: null, depositRefund: null, handoverAt: null });
  });

  it('rejects a cash amount that is not a multiple of 5 (C32)', () => {
    expect(() => mapBooking({ ...booking, payableAtHandover: 1243 })).toThrow();
  });

  it('maps a quote and counts unavailable lines', () => {
    const q = mapQuote({
      startTime: booking.startTime,
      endTime: booking.endTime,
      items: [
        {
          kind: 'TOOL',
          refId: 1,
          name: 'مثقب',
          available: true,
          rent: 240,
          deposit: 1000,
          protectionFee: 0,
        },
        {
          kind: 'TOOL',
          refId: 5,
          name: 'مفك',
          available: false,
          rent: 160,
          deposit: 600,
          protectionFee: 0,
        },
      ],
      packages: [],
      totals,
      payableAtHandover: 1240,
    });
    expect(q.unavailableCount).toBe(1);
    expect(q).toMatchObject({ delivery: null, technicianFee: null });
  });

  it('maps a list with its page count', () => {
    const list = mapBookingList({ items: [], page: 1, pageSize: 12, total: 13 });
    expect(list.pageCount).toBe(2);
  });
});
