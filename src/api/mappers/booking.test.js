import { describe, expect, it } from 'vitest';
import confirmSample from '../../../docs/reports/samples/confirm.json';
import detailSample from '../../../docs/reports/samples/detail.json';
import cancelSample from '../../../docs/reports/samples/cancel.json';
import mySample from '../../../docs/reports/samples/my.json';
import { mapBooking, mapBookingList } from './booking';

// Real responses of the test server (khan-api Full, 2026-12-03), envelope removed.
const confirm = confirmSample.data;
const detail = detailSample.data;

describe('booking mappers on the real server samples (R2, khan-api Full)', () => {
  it('maps a confirmed booking: no start time, the server rent total, HOUR/DAY types', () => {
    const b = mapBooking(confirm);
    expect(b).toMatchObject({
      code: 'KH-000002',
      status: 'CONFIRMED',
      rentalType: 'DAY',
      duration: 1,
      rentalTotal: 300,
      startTime: null,
      endTime: null,
      delivery: null,
      technicianRequest: null,
      itemCount: 1,
    });
    expect(b.items[0]).toMatchObject({
      toolName: 'منشار كهربائي',
      priceAtBooking: 300,
      depositAmountAtBooking: 1000,
      handoverAt: null,
      depositRefund: null,
    });
    expect(b.items[0].imageUrl).toMatch(/uploads\/tools\/images\//);
  });

  it('takes the cancel deadline from the server (R12)', () => {
    const b = mapBooking(detail);
    expect(b.cancellableUntil).toBe('2026-12-03T13:34:22.217Z');
    expect(b.canCancel).toBe(true);
    // No deadline in the confirm response → no cancel button from it.
    expect(mapBooking(confirm).canCancel).toBe(false);
  });

  it('maps a cancelled booking, and CANCELLED + NO_SHOW as the NO_SHOW state (OQ-05)', () => {
    const b = mapBooking(cancelSample.data);
    expect(b).toMatchObject({
      status: 'CANCELLED',
      cancelReason: 'CUSTOMER_REQUEST',
      canCancel: false,
    });
    expect(mapBooking({ ...cancelSample.data, cancelReason: 'NO_SHOW' }).status).toBe('NO_SHOW');
  });

  it('maps HOURLY to HOUR', () => {
    expect(mapBooking({ ...confirm, rentalType: 'HOURLY' }).rentalType).toBe('HOUR');
  });

  it('maps the list rows (no items in them) with the page count', () => {
    const list = mapBookingList(mySample.data, { page: 1, pageSize: 10 });
    expect(list).toMatchObject({ page: 1, pageSize: 10, total: 1, pageCount: 1 });
    expect(list.items[0]).toMatchObject({ code: 'KH-000002', items: [], itemCount: 1 });
  });
});

describe('booking details for the redesigned page (Figma 2026-12-05)', () => {
  it('reads who accepted the technician request and the amount due, when sent', () => {
    const b = mapBooking({
      ...detail,
      amountDueAtHandover: 4070,
      technicianAssignment: {
        id: 9,
        status: 'ACCEPTED',
        technicianFee: 1000,
        technician: { firstName: 'خالد', lastName: 'الفني', phone: '0944444444' },
      },
    });
    expect(b.amountDueAtHandover).toBe(4070);
    expect(b.technicianRequest).toMatchObject({
      status: 'ACCEPTED',
      technicianName: 'خالد الفني',
      technicianPhone: '0944444444',
      technicianFee: 1000,
    });
  });

  it('leaves them empty when the server does not send them', () => {
    const b = mapBooking({ ...detail, technicianAssignment: { id: 9, status: 'OPEN' } });
    expect(b.amountDueAtHandover).toBeNull();
    expect(b.technicianRequest).toMatchObject({ technicianName: null, technicianFee: null });
  });
});
