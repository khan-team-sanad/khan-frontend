import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { mockClock } from '@/mocks/devState';
import { createBooking } from '@/mocks/handlers/bookings';
import { adminService } from '@/services/admin.service';
import { renderApp, signInAs } from './renderApp';

/**
 * P6 acceptance criteria (CLAUDE.md §7, P6) on the admin screens and the mock server.
 * Seed scenario (رنا): B4 CONFIRMED today (grinder), B5 ACTIVE with delivery + collection,
 * B6 ACTIVE overdue, B7 RETURNED with a COMPLETED unpaid technician visit, B8 CONFIRMED with an
 * OPEN technician request, B9 CONFIRMED started 1 h ago with an UNFULFILLED request.
 */
const ADMIN = '0900000000';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const photo = () => new File(['fake-image'], 'photo.jpg', { type: 'image/jpeg' });

/**
 * An ACTIVE booking of the drill (daily 240) that ended `lateMs` ago, handed over at its start.
 * @param {{ lateMs?: number, protection?: boolean, items?: object[], returnMethod?: string, location?: object }} options
 */
function activeBooking({
  lateMs = 0,
  protection = false,
  items = [{ kind: 'TOOL', id: 1 }],
  returnMethod = 'SELF',
  location,
} = {}) {
  const tomorrow = new Date(mockClock.nowMs() + 24 * HOUR);
  tomorrow.setUTCHours(7, 0, 0, 0);
  const { booking, error } = createBooking(db.findById('users', 2), {
    items,
    rentalType: 'DAY',
    startTime: tomorrow.toISOString(),
    duration: 1,
    deliveryMethod: 'PICKUP',
    returnMethod,
    ...(location ? { location } : {}),
    protectionSelected: protection,
    technicianRequested: false,
  });
  if (error) throw new Error(error.message);
  const end = mockClock.nowMs() - lateMs;
  const start = end - 24 * HOUR;
  db.update('bookings', booking.id, {
    status: 'ACTIVE',
    startTime: new Date(start).toISOString(),
    endTime: new Date(end).toISOString(),
  });
  db.filter('bookingItems', (i) => i.bookingId === booking.id).forEach((i) =>
    db.insert('inspections', {
      bookingItemId: i.id,
      handoverImageUrl: 'x',
      handoverAt: new Date(start).toISOString(),
    }),
  );
  return db.findById('bookings', booking.id);
}

function returnBody(booking, damage, at = new Date(mockClock.nowMs()).toISOString()) {
  const items = db.filter('bookingItems', (i) => i.bookingId === booking.id);
  return {
    items: items.map((i, idx) => ({
      bookingItemId: i.id,
      actualReturnTime: at,
      damageLevel: Array.isArray(damage) ? damage[idx] : damage,
    })),
  };
}

describe('P6-1: handover needs a photo per tool; then ACTIVE and units RENTED (C5, C69)', () => {
  it('blocks without a photo, then hands over and records the cash movements', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/bookings/4');
    await user.click(await screen.findByRole('button', { name: 'بدء التسليم' }));
    expect(await screen.findByText('حركة «إيجار»')).toBeTruthy();
    const confirm = screen.getByRole('button', { name: 'تأكيد التسليم' });

    await user.click(confirm);
    expect(await screen.findByText('صورة التسليم مطلوبة لكل أداة.')).toBeTruthy();
    expect(db.findById('bookings', 4).status).toBe('CONFIRMED');

    await user.upload(screen.getByLabelText('صورة تسليم جلاخة زاوية'), photo());
    expect(await screen.findByText('رُفعت الصورة')).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: /استلمت المبلغ نقداً/ }));
    await user.click(confirm);

    await waitFor(() => expect(db.findById('bookings', 4).status).toBe('ACTIVE'));
    expect(db.findById('toolUnits', 8).status).toBe('RENTED');
    const types = db.filter('payments', (p) => p.bookingId === 4).map((p) => [p.type, p.amount]);
    expect(types).toEqual([
      ['RENT', 60],
      ['DEPOSIT', 800],
    ]);
    expect(await screen.findByRole('button', { name: 'تسجيل الإرجاع' })).toBeTruthy();
  });

  it('the server refuses a handover without photos (R10)', async () => {
    signInAs(ADMIN);
    await expect(
      adminService.handover(4, {
        items: [{ bookingItemId: 4, imageId: 999 }],
        confirmCashReceived: true,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('P6-2: settlement figures are the server’s; no field to type a refund (§2.4)', () => {
  it('shows the previewed late fee and refund and has no amount input', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/bookings/6');
    await user.click(await screen.findByRole('button', { name: 'تسجيل الإرجاع' }));
    await user.click(await screen.findByRole('radio', { name: 'سليمة' }));
    const panel = await screen.findByRole('region', { name: 'التسوية كما حسبها الخادم' });
    // B6: daily 450, a little over 3 h late → every started hour counts (C35): 4 × 450 / 24 = 75.
    expect(within(panel).getAllByText('75 ل.س').length).toBeGreaterThan(0);
    expect(within(panel).getAllByText('2,500 ل.س').length).toBeGreaterThan(0);
    expect(screen.queryByRole('spinbutton')).toBeNull();
    expect(screen.queryByLabelText(/مبلغ|استرداد/)).toBeNull();
  });
});

describe('P6-3: late fee on requirements §2.5 data (daily 240)', () => {
  it.each([
    [10 * MINUTE, 0],
    [20 * MINUTE, 10],
    [80 * MINUTE, 20],
    [24 * HOUR, 240],
  ])('late %i ms → %i', async (lateMs, fee) => {
    signInAs(ADMIN);
    const b = activeBooking({ lateMs });
    // Exactly end + lateness, so elapsed test time cannot cross an hour boundary.
    const at = new Date(Date.parse(b.endTime) + lateMs).toISOString();
    const preview = await adminService.returnPreview(b.id, returnBody(b, 'NONE', at));
    expect(preview.items[0].lateFee).toBe(fee);
  });
});

describe('P6-4 and P6-5: deposit refund by damage and protection (C13, C23)', () => {
  it.each([
    [true, 'MINOR', 1000],
    [false, 'MINOR', 0],
    [true, 'MAJOR', 0],
    [false, 'NONE', 1000],
  ])('protection %s + %s → refund %i', async (protection, damage, refund) => {
    signInAs(ADMIN);
    const b = activeBooking({ protection });
    const preview = await adminService.returnPreview(b.id, returnBody(b, damage));
    expect(preview.items[0].depositRefund).toBe(refund);
  });

  it('a three-tool package with one tool damaged keeps only that deposit', async () => {
    db.insert('packages', {
      id: 50,
      name: 'ثلاثية',
      description: null,
      imageUrl: null,
      hourlyPrice: 30,
      dailyPrice: 500,
    });
    [1, 5, 7].forEach((toolId) => db.insert('packageTools', { packageId: 50, toolId }));
    signInAs(ADMIN);
    const b = activeBooking({ items: [{ kind: 'PACKAGE', id: 50 }] });
    const preview = await adminService.returnPreview(
      b.id,
      returnBody(b, ['NONE', 'MAJOR', 'NONE']),
    );
    expect(preview.items.map((i) => i.depositRefund)).toEqual([1000, 0, 800]);
    expect(preview.depositToRefund).toBe(1800);
  });
});

describe('P6-6: COLLECTION accepts an earlier return time (C56)', () => {
  it('the form offers the time for COLLECTION and the server accepts an earlier one', async () => {
    signInAs(ADMIN);
    const b = activeBooking({
      lateMs: 2 * HOUR,
      returnMethod: 'COLLECTION',
      location: { lat: 33.52, lng: 36.276, addressText: 'المزرعة' },
    });
    const earlier = new Date(Date.parse(b.endTime) - 30 * MINUTE).toISOString();
    const preview = await adminService.returnPreview(b.id, returnBody(b, 'NONE', earlier));
    expect(preview.items[0]).toMatchObject({ lateMinutes: 0, lateFee: 0 });

    const { user } = renderApp(`/admin/bookings/${b.id}`);
    await user.click(await screen.findByRole('button', { name: 'تسجيل الإرجاع' }));
    expect(await screen.findByText('وقت الاستلام الفعلي')).toBeTruthy();
    expect(screen.getByText(/يمكن أن يكون أبكر من الآن/)).toBeTruthy();
  });

  it('SELF uses «now»', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/bookings/6');
    await user.click(await screen.findByRole('button', { name: 'تسجيل الإرجاع' }));
    expect(await screen.findByText(/^الآن ·/)).toBeTruthy();
  });

  it('a full return: photo, damage, settlement → RETURNED, unit back AVAILABLE', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/bookings/6');
    await user.click(await screen.findByRole('button', { name: 'تسجيل الإرجاع' }));
    await user.click(await screen.findByRole('radio', { name: 'ضرر بسيط' }));
    await user.upload(screen.getByLabelText('صورة إرجاع آلة تلميع أرضيات'), photo());
    await screen.findByText('رُفعت الصورة');
    await screen.findByRole('region', { name: 'التسوية كما حسبها الخادم' });
    await user.click(screen.getByRole('checkbox', { name: /قبضت الغرامة وأعدت الوديعة/ }));
    await user.click(screen.getByRole('button', { name: 'تأكيد الإرجاع' }));
    await waitFor(() => expect(db.findById('bookings', 6).status).toBe('RETURNED'));
    expect(db.findById('toolUnits', 11).status).toBe('AVAILABLE');
    // MINOR with protection (B6 has it): full refund, recorded with the late fee.
    const types = db.filter(
      'payments',
      (p) => p.bookingId === 6 && ['LATE_FEE', 'DEPOSIT_REFUND'].includes(p.type),
    );
    expect(types.map((p) => [p.type, p.amount])).toEqual([
      ['LATE_FEE', 75],
      ['DEPOSIT_REFUND', 2500],
    ]);
  });

  it('MAJOR sends the unit to maintenance and lists its future bookings (OQ-23, C38)', async () => {
    signInAs(ADMIN);
    const b = activeBooking();
    const unitId = db.find('bookingItems', (i) => i.bookingId === b.id).toolUnitId;
    // A future booking already on the same unit.
    const later = createBooking(db.findById('users', 3), {
      items: [
        { kind: 'TOOL', id: 1 },
        { kind: 'TOOL', id: 1 },
      ],
      rentalType: 'DAY',
      startTime: new Date(mockClock.nowMs() + 3 * 24 * HOUR).toISOString(),
      duration: 1,
      deliveryMethod: 'PICKUP',
      returnMethod: 'SELF',
      protectionSelected: false,
      technicianRequested: false,
    }).booking;
    db.insert('media', { id: 900, url: 'mock://x' });
    const items = db.filter('bookingItems', (i) => i.bookingId === b.id);
    const result = await adminService.returnBooking(b.id, {
      items: items.map((i) => ({
        bookingItemId: i.id,
        actualReturnTime: new Date(mockClock.nowMs()).toISOString(),
        damageLevel: 'MAJOR',
        imageId: 900,
      })),
      confirmSettlement: true,
    });
    expect(db.findById('toolUnits', unitId).status).toBe('MAINTENANCE');
    expect(result.affectedBookings.map((a) => a.code)).toContain(later.code);
  });
});

describe('P6-7: cancel cancels the technician request (C42); no-show frees the tools (C41)', () => {
  it('admin cancel with a reason', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/bookings/8');
    await user.click(await screen.findByRole('button', { name: 'إلغاء الحجز' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'إلغاء الحجز' }));
    expect(await within(dialog).findByText('اختر سبب الإلغاء.')).toBeTruthy();
    await user.click(within(dialog).getByRole('radio', { name: /تعذّر التوصيل/ }));
    await user.click(within(dialog).getByRole('button', { name: 'إلغاء الحجز' }));
    await waitFor(() => expect(db.findById('bookings', 8).status).toBe('CANCELLED'));
    expect(db.findById('bookings', 8).cancelReason).toBe('DELIVERY_NOT_POSSIBLE');
    expect(db.find('technicianAssignments', (t) => t.bookingId === 8).status).toBe('CANCELLED');
  });

  it('no-show: NO_SHOW state, tools free again, counted for the customer', async () => {
    signInAs(ADMIN);
    const before = db.filter(
      'bookings',
      (b) => b.customerId === 8 && b.status === 'NO_SHOW',
    ).length;
    const { user } = renderApp('/admin/bookings/4');
    await user.click(await screen.findByRole('button', { name: 'لم يحضر الزبون' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'تسجيل عدم الحضور' }));
    await waitFor(() => expect(db.findById('bookings', 4).status).toBe('NO_SHOW'));
    expect(db.filter('bookings', (b) => b.customerId === 8 && b.status === 'NO_SHOW')).toHaveLength(
      before + 1,
    );
    expect(await screen.findByText('لا إجراءات متاحة لهذا الحجز في حالته الحالية.')).toBeTruthy();
  });

  it('the server refuses a transition the state does not allow (INVALID_STATE)', async () => {
    signInAs(ADMIN);
    await expect(adminService.cancel(5, 'CUSTOMER_REQUEST')).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });
    await expect(adminService.noShow(7)).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });
});

describe('P6-8: UNFULFILLED for an OPEN request past the booking start (C17)', () => {
  it('appears on the board and in the requests list', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin');
    const section = await screen.findByRole('region', { name: /طلبات فني لم تُنفّذ/ });
    expect(within(section).getByText('KH-1009')).toBeTruthy();
    await user.click(within(section).getByRole('link', { name: 'كل الطلبات' }));
    expect(await screen.findByText('لم يُنفّذ', { selector: 'span' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'KH-1009' })).toBeTruthy();
  });
});

describe('P6-9: no extend, no manual technician assignment, no reject', () => {
  it.each([4, 5, 7])('booking %i offers none of them', async (id) => {
    signInAs(ADMIN);
    renderApp(`/admin/bookings/${id}`);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('button', { name: /تمديد|تعيين|رفض/ })).toBeNull();
  });
});

describe('Board, driver and technician payout', () => {
  it('the board groups today, overdue, ending soon and affected (C28, C29)', async () => {
    signInAs(ADMIN);
    renderApp('/admin');
    const region = (name) => screen.findByRole('region', { name: new RegExp(name) });
    expect(within(await region('تسليمات اليوم')).getByText('KH-1004')).toBeTruthy();
    expect(within(await region('متأخرة عن موعد الإرجاع')).getByText('KH-1006')).toBeTruthy();
    expect(within(await region('تنتهي قريباً')).getByText('KH-1005')).toBeTruthy();
    const affected = await region('حجوزات متأثرة');
    expect(within(affected).getByText('KH-1001')).toBeTruthy();
    expect(within(affected).getByText('القطعة LAD-01 في الصيانة')).toBeTruthy();
  });

  it('sets the driver (C58) and validates the phone', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/bookings/5');
    await user.click(await screen.findByRole('button', { name: 'بيانات السائق' }));
    const dialog = await screen.findByRole('dialog');
    const phone = within(dialog).getByLabelText(/رقم السائق/);
    await user.clear(phone);
    await user.type(phone, '123');
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    expect(await within(dialog).findByText('رقم سوري يبدأ بـ 09 من 10 أرقام.')).toBeTruthy();
    await user.clear(phone);
    await user.type(phone, '0933555666');
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    await waitFor(() =>
      expect(db.find('bookingDeliveries', (d) => d.bookingId === 5).driverPhone).toBe('0933555666'),
    );
  });

  it('records a technician payout once (C64), with the server amount', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/technician-requests?status=COMPLETED');
    await user.click(await screen.findByRole('button', { name: 'تسجيل الصرف' }));
    const dialog = await screen.findByRole('dialog');
    // 2000 × 60 % = 1200.
    expect(within(dialog).getByText('1,200 ل.س')).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'سلّمت المبلغ للفني' }));
    expect(await screen.findByText('صُرف')).toBeTruthy();
    expect(db.filter('payments', (p) => p.type === 'TECHNICIAN_PAYOUT')).toHaveLength(1);
    await expect(adminService.techPayout(2)).rejects.toMatchObject({ code: 'ALREADY_PAID' });
  });

  it('a customer cannot open the admin board (403)', async () => {
    signInAs('0911111111');
    const { router } = renderApp('/admin');
    await waitFor(() => expect(router.state.location.pathname).toBe('/403'));
  });
});
