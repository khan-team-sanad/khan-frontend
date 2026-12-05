import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { mockClock } from '@/mocks/devState';
import { createBooking } from '@/mocks/handlers/bookings';
import { adminService } from '@/services/admin.service';
import { renderApp, signInAs } from './renderApp';

/**
 * P6 acceptance criteria on the backend's contract (khan-api Full §5, §7, 2026-12-03), run
 * on the mock server. Seed scenario (رنا): B4 CONFIRMED (grinder), B5 ACTIVE with delivery +
 * collection ending soon, B6 ACTIVE overdue with protection, B7 RETURNED with a COMPLETED
 * unpaid technician visit, B8 and B9 CONFIRMED with OPEN technician requests.
 */
const ADMIN = '0900000000';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const photo = () => new File(['fake-image'], 'photo.jpg', { type: 'image/jpeg' });
const LOCATION = { lat: 33.52, lng: 36.276, addressText: 'المزرعة' };

/**
 * An ACTIVE booking of the drill (daily 240) that ended `lateMs` ago. COLLECTION by default,
 * so a test can send the driver's exact pickup time (C56) and stay clear of hour boundaries.
 * @param {{ lateMs?: number, protection?: boolean, items?: object[], returnMethod?: string }} options
 */
function activeBooking({
  lateMs = 0,
  protection = false,
  items = [{ kind: 'TOOL', id: 1 }],
  returnMethod = 'COLLECTION',
} = {}) {
  const tomorrow = new Date(mockClock.nowMs() + 24 * HOUR);
  // 10:00Z: at least 10 h ahead at any hour, so the seed's B4 (now +2 h to +6 h, plus the
  // 2 h buffer) never overlaps it; 07:00Z did between 23:00Z and 01:00Z.
  tomorrow.setUTCHours(10, 0, 0, 0);
  const { booking, error } = createBooking(db.findById('users', 2), {
    items,
    rentalType: 'DAY',
    startTime: tomorrow.toISOString(),
    duration: 1,
    deliveryMethod: 'PICKUP',
    returnMethod,
    ...(returnMethod === 'COLLECTION' ? { location: LOCATION } : {}),
    protectionSelected: protection,
    technicianRequested: false,
  });
  if (error) throw new Error(error.message);
  const end = mockClock.nowMs() - lateMs;
  db.update('bookings', booking.id, {
    status: 'ACTIVE',
    startTime: new Date(end - 24 * HOUR).toISOString(),
    endTime: new Date(end).toISOString(),
  });
  return db.findById('bookings', booking.id);
}

const linesOf = (booking) => db.filter('bookingItems', (i) => i.bookingId === booking.id);

/** Records the return of one line through the service, as the screen does. */
const returnLine = (booking, item, damageLevel, actualReturnTime) =>
  adminService.returnItem(booking.id, {
    itemId: item.id,
    damageLevel,
    actualReturnTime,
    photo: photo(),
  });

describe('P6-1: handover needs a photo per tool; then ACTIVE and units RENTED (C5, C69, C93)', () => {
  it('blocks without a photo, then hands over and records the cash movements', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/bookings/4');
    await user.click(await screen.findByRole('button', { name: 'بدء التسليم' }));
    // The amount due is the server's (amountDueAtHandover): rent 60 + deposit 800.
    const due = await screen.findByRole('region', { name: 'المطلوب عند التسليم' });
    expect(within(due).getByText('860 ل.س')).toBeTruthy();
    const confirm = screen.getByRole('button', { name: 'تأكيد التسليم' });

    await user.click(confirm);
    expect(await screen.findByText('صورة التسليم مطلوبة لكل أداة.')).toBeTruthy();
    expect(db.findById('bookings', 4).status).toBe('CONFIRMED');

    await user.upload(screen.getByLabelText('صورة تسليم جلاخة زاوية'), photo());
    expect(await screen.findByText('الصورة جاهزة')).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: /استلمت المبلغ نقداً/ }));
    await user.click(confirm);

    await waitFor(() => expect(db.findById('bookings', 4).status).toBe('ACTIVE'));
    expect(db.findById('toolUnits', 8).status).toBe('RENTED');
    // The rental clock starts at handover (C93).
    expect(Date.parse(db.findById('bookings', 4).startTime)).toBeGreaterThan(Date.now() - HOUR);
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
      adminService.handover(4, { items: [{ bookingItemId: 4, photo: undefined }] }),
    ).rejects.toMatchObject({ status: 400 });
    expect(db.findById('bookings', 4).status).toBe('CONFIRMED');
  });
});

describe('P6-2: return one copy at a time; the figures are the server’s (§2.4, C72)', () => {
  it('records a line, shows the server’s late fee and refund, and has no amount input', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/bookings/6');
    await user.click(await screen.findByRole('button', { name: 'تسجيل الإرجاع' }));
    expect(screen.queryByRole('spinbutton')).toBeNull();
    expect(screen.queryByLabelText(/مبلغ|استرداد/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'تسجيل إرجاع هذه الأداة' }));
    expect(await screen.findByText('اختر مستوى الضرر.')).toBeTruthy();
    expect(screen.getByText('صورة الإرجاع مطلوبة.')).toBeTruthy();

    await user.click(screen.getByRole('radio', { name: 'ضرر بسيط' }));
    await user.upload(screen.getByLabelText('صورة إرجاع آلة تلميع أرضيات'), photo());
    await screen.findByText('الصورة جاهزة');
    await user.click(screen.getByRole('button', { name: 'تسجيل إرجاع هذه الأداة' }));

    await waitFor(() => expect(db.findById('bookings', 6).status).toBe('RETURNED'));
    expect(db.findById('toolUnits', 11).status).toBe('AVAILABLE');
    // B6: daily 450, a little over 3 h late → every started hour counts (C35): 4 × 450 / 24 = 75.
    // MINOR with protection (B6 has it): full refund.
    const moves = db.filter(
      'payments',
      (p) => p.bookingId === 6 && ['LATE_FEE', 'DEPOSIT_REFUND'].includes(p.type),
    );
    expect(moves.map((p) => [p.type, p.amount])).toEqual([
      ['LATE_FEE', 75],
      ['DEPOSIT_REFUND', 2500],
    ]);
    expect(await screen.findByText('أُغلقت كل أدوات الحجز.')).toBeTruthy();
    expect(screen.getAllByText('75 ل.س').length).toBeGreaterThan(0);
    expect(screen.getAllByText('2,500 ل.س').length).toBeGreaterThan(0);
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
    const view = await returnLine(b, linesOf(b)[0], 'NONE', at);
    expect(view.items[0].lateFee).toBe(fee);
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
    const view = await returnLine(b, linesOf(b)[0], damage);
    expect(view.items[0].depositRefund).toBe(refund);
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
    const lines = linesOf(b);
    await returnLine(b, lines[0], 'NONE');
    await returnLine(b, lines[1], 'MAJOR');
    const view = await returnLine(b, lines[2], 'NONE');
    expect(view.items.map((i) => i.depositRefund)).toEqual([1000, 0, 800]);
    expect(view.status).toBe('RETURNED');
  });

  it('the booking stays ACTIVE until its last copy is closed (C72)', async () => {
    signInAs(ADMIN);
    const b = activeBooking({
      items: [
        { kind: 'TOOL', id: 1 },
        { kind: 'TOOL', id: 1 },
      ],
    });
    const view = await returnLine(b, linesOf(b)[0], 'NONE');
    expect(view.status).toBe('ACTIVE');
    expect(view.items.map((i) => i.closed)).toEqual([true, false]);
  });
});

describe('P6-6: COLLECTION accepts an earlier return time (C56)', () => {
  it('the form offers the time for COLLECTION and the server accepts an earlier one', async () => {
    signInAs(ADMIN);
    const b = activeBooking({ lateMs: 2 * HOUR });
    const earlier = new Date(Date.parse(b.endTime) - 30 * MINUTE).toISOString();
    const view = await returnLine(b, linesOf(b)[0], 'NONE', earlier);
    expect(view.items[0]).toMatchObject({ lateFee: 0, actualReturnTime: earlier });

    const other = activeBooking();
    const { user } = renderApp(`/admin/bookings/${other.id}`);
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

  it('a lost copy keeps its deposit, the unit becomes LOST and the line closes', async () => {
    signInAs(ADMIN);
    const b = activeBooking();
    const line = linesOf(b)[0];
    const { user } = renderApp(`/admin/bookings/${b.id}`);
    await user.click(await screen.findByRole('button', { name: 'تسجيل الإرجاع' }));
    await user.click(await screen.findByRole('button', { name: 'مفقودة أو مسروقة' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'تسجيلها مفقودة' }));
    await waitFor(() => expect(db.findById('bookings', b.id).status).toBe('RETURNED'));
    expect(db.findById('toolUnits', line.toolUnitId).status).toBe('LOST');
    expect(db.findById('bookingItems', line.id).depositRefund).toBe(0);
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

  it('no-show: cancelled as NO_SHOW, counted for the customer', async () => {
    signInAs(ADMIN);
    const before = db.findById('users', 8).noShowCount ?? 0;
    const { user } = renderApp('/admin/bookings/4');
    await user.click(await screen.findByRole('button', { name: 'لم يحضر الزبون' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'تسجيل عدم الحضور' }));
    await waitFor(() => expect(db.findById('bookings', 4).cancelReason).toBe('NO_SHOW'));
    expect(db.findById('bookings', 4).status).toBe('CANCELLED');
    expect(db.findById('users', 8).noShowCount).toBe(before + 1);
    expect(await screen.findByText('لا إجراءات متاحة لهذا الحجز في حالته الحالية.')).toBeTruthy();
  });

  it('the server refuses an action the state does not allow (R10)', async () => {
    signInAs(ADMIN);
    await expect(adminService.cancel(5, 'CUSTOMER_REQUEST')).rejects.toMatchObject({
      status: 400,
      message: 'الإلغاء قبل التسليم فقط.',
    });
    await expect(adminService.noShow(7)).rejects.toMatchObject({ status: 400 });
  });
});

describe('P6-8: open technician requests on the board', () => {
  it('appear on the board and link to the filtered list', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin');
    const section = await screen.findByRole('region', { name: /طلبات فني مفتوحة/ });
    expect(await within(section).findByText('KH-1008')).toBeTruthy();
    expect(within(section).getByText('KH-1009')).toBeTruthy();
    await user.click(within(section).getByRole('link', { name: 'كل الطلبات' }));
    expect(await screen.findByRole('link', { name: 'KH-1009' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'مفتوح' }).getAttribute('aria-selected')).toBe('true');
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
  it('the board groups waiting, overdue and ending soon (C28, C29; OQ-53)', async () => {
    signInAs(ADMIN);
    renderApp('/admin');
    const region = (name) => screen.findByRole('region', { name: new RegExp(name) });
    expect(await within(await region('بانتظار التسليم')).findByText('KH-1004')).toBeTruthy();
    expect(await within(await region('متأخرة عن موعد الإرجاع')).findByText('KH-1006')).toBeTruthy();
    expect(await within(await region('تنتهي قريباً')).findByText('KH-1005')).toBeTruthy();
    expect(await within(await region('جارية الآن')).findByText('KH-1005')).toBeTruthy();
  });

  it('sets the driver (C58); the server validates the phone', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/bookings/5');
    await user.click(await screen.findByRole('button', { name: 'بيانات السائق' }));
    const dialog = await screen.findByRole('dialog');
    const phone = within(dialog).getByLabelText(/رقم السائق/);
    await user.clear(phone);
    await user.type(phone, '123');
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    expect(await within(dialog).findByText(/رقم سوري يبدأ بـ 09/)).toBeTruthy();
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
    // The balance panel shows what the server says is owed: 2000 × 60 % = 1200.
    const balances = await screen.findByRole('region', { name: 'مستحقات غير مصروفة' });
    expect(within(balances).getByText('1,200 ل.س')).toBeTruthy();
    await user.click(await screen.findByRole('button', { name: 'تسجيل الصرف' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('1,200 ل.س')).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'سلّمت المبلغ للفني' }));
    expect(await screen.findByText('صُرف')).toBeTruthy();
    expect(db.filter('payments', (p) => p.type === 'TECHNICIAN_PAYOUT')).toHaveLength(1);
    await expect(
      adminService.payTechnician({ technicianId: 5, assignmentIds: [2] }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('reopens an accepted request (OQ-19)', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/technician-requests?status=ACCEPTED');
    await user.click(await screen.findByRole('button', { name: 'إعادة فتح' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'إعادة الفتح' }));
    await waitFor(() => expect(db.findById('technicianAssignments', 1).status).toBe('OPEN'));
    expect(db.findById('technicianAssignments', 1).technicianId).toBeNull();
  });

  it('a customer cannot open the admin board (403)', async () => {
    signInAs('0911111111');
    const { router } = renderApp('/admin');
    await waitFor(() => expect(router.state.location.pathname).toBe('/403'));
  });
});
