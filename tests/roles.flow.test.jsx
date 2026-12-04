import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { mockClock } from '@/mocks/devState';
import { createBooking } from '@/mocks/handlers/bookings';
import { acceptRequest } from '@/mocks/handlers/roles';
import { adminService } from '@/services/admin.service';
import { http } from '@/api/client';
import { useAuthStore } from '@/store/authStore';
import { currentPath, renderApp, signInAs } from './renderApp';

/**
 * P8 acceptance criteria (CLAUDE.md §7, P8). Seed: request #3 (KH-1008, OPEN, رنا 0977777777),
 * request #1 (KH-1006) ACCEPTED by خالد, ليلى owns SAW-01 (40 %) with earning #1 PENDING,
 * KH-1009 (saw, 3 h) CONFIRMED and not handed over yet.
 */
const KHALED = '0944444444';
const MAZEN = '0955555555';
const LAILA = '0933333333';
const RANA_PHONE = '0977777777';

describe('P8-1: an open request reveals neither the customer phone nor the address (G7)', () => {
  it('on screen', async () => {
    signInAs(KHALED);
    renderApp('/technician/requests');
    expect(await screen.findByText('KH-1008')).toBeTruthy();
    expect(document.body.textContent).not.toContain(RANA_PHONE);
    expect(screen.getAllByText('رقم الزبون وعنوانه يظهران بعد القبول.').length).toBeGreaterThan(0);
  });

  it('in the server response, and the mapper drops them anyway', async () => {
    signInAs(KHALED);
    const raw = await http.get('/technician-requests/open');
    const text = JSON.stringify(raw);
    expect(text).not.toContain(RANA_PHONE);
    expect(text).not.toMatch(/customer|addressText|latitude/);
    expect(raw.items[0].booking).toEqual(expect.objectContaining({ code: expect.any(String) }));
  });

  it('a request shows only 30 minutes after confirmation (C100)', async () => {
    db.update('bookings', 8, {
      createdAt: new Date(mockClock.nowMs() - 10 * 60_000).toISOString(),
    });
    signInAs(KHALED);
    renderApp('/technician/requests');
    expect(await screen.findByText('KH-1009')).toBeTruthy();
    expect(screen.queryByText('KH-1008')).toBeNull();
  });

  it('after acceptance the visit shows the phone and the address', async () => {
    signInAs(KHALED);
    const { user, router } = renderApp('/technician/requests');
    const card = (await screen.findByText('KH-1008')).closest('article');
    await user.click(within(card).getByRole('button', { name: 'قبول الطلب' }));
    await waitFor(() => expect(currentPath(router)).toBe('/technician/visits/3'));
    expect(await screen.findByText(RANA_PHONE)).toBeTruthy();
    // KH-1008 is PICKUP: the backend sends no delivery, so no address and no maps link.
    expect(screen.getByText(/يستلم الزبون الأدوات من المقر/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /افتح الموقع في الخرائط/ })).toBeNull();
  });
});

describe('P8-2: two technicians accept together, one wins (C1)', () => {
  it('the atomic update lets exactly one through', () => {
    const results = [
      acceptRequest(db.findById('users', 5), 3),
      acceptRequest(db.findById('users', 6), 3),
    ];
    expect(results.filter((r) => r.visit)).toHaveLength(1);
    expect(results.find((r) => r.error)).toBeTruthy();
    expect(db.findById('technicianAssignments', 3)).toMatchObject({
      status: 'ACCEPTED',
      technicianId: 5,
    });
  });

  it('the loser sees «أخذ فني آخر هذا الطلب» and the request disappears', async () => {
    signInAs(MAZEN);
    const { user } = renderApp('/technician/requests');
    const card = (await screen.findByText('KH-1008')).closest('article');
    acceptRequest(db.findById('users', 5), 3); // خالد is faster
    await user.click(within(card).getByRole('button', { name: 'قبول الطلب' }));
    expect(await screen.findByText('أخذ فني آخر هذا الطلب.')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('KH-1008')).toBeNull());
  });

  it('a technician cannot accept the request of his own booking (C68)', async () => {
    const start = new Date(mockClock.nowMs() + 2 * 24 * 3_600_000);
    start.setUTCHours(7, 0, 0, 0);
    const { booking } = createBooking(db.findById('users', 5), {
      items: [{ kind: 'TOOL', id: 7 }],
      rentalType: 'DAY',
      startTime: start.toISOString(),
      duration: 1,
      deliveryMethod: 'PICKUP',
      returnMethod: 'SELF',
      protectionSelected: false,
      technicianRequested: true,
    });
    mockClock.advance(31 * 60_000); // visible after 30 minutes (C100)
    signInAs(KHALED);
    const { user } = renderApp('/technician/requests');
    const card = (await screen.findByText(booking.code)).closest('article');
    await user.click(within(card).getByRole('button', { name: 'قبول الطلب' }));
    expect(await within(card).findByText('لا يمكنك قبول طلب لحجزك.')).toBeTruthy();
  });
});

describe('P8-3: no cancel button after acceptance (C18)', () => {
  it('the visit offers «تم التنفيذ» and nothing to cancel', async () => {
    signInAs(KHALED);
    const { user } = renderApp('/technician/visits/1');
    const done = await screen.findByRole('button', { name: 'تم التنفيذ' });
    expect(screen.queryByRole('button', { name: /إلغاء/ })).toBeNull();
    await user.click(done);
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'نعم، نفّذتها' }));
    await waitFor(() => expect(db.findById('technicianAssignments', 1).status).toBe('COMPLETED'));
    expect(await screen.findByText(/^نُفّذت/)).toBeTruthy();
  });

  it('«زياراتي» lists upcoming and past visits', async () => {
    signInAs(KHALED);
    const { user } = renderApp('/technician/visits');
    expect(await screen.findByText('KH-1006')).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: 'السابقة' }));
    expect(await screen.findByText('KH-1007')).toBeTruthy();
  });
});

describe('P8-4: the owner sees an earning at handover, not at return (C62)', () => {
  it('handing over the saw creates a PENDING earning visible at once', async () => {
    signInAs('0900000000');
    const item = db.find('bookingItems', (i) => i.bookingId === 9);
    await adminService.handover(9, {
      items: [
        {
          bookingItemId: item.id,
          photo: new File(['img'], 'saw.jpg', { type: 'image/jpeg' }),
        },
      ],
    });
    expect(db.findById('bookings', 9).status).toBe('ACTIVE');

    useAuthStore.setState({ token: null, user: null });
    signInAs(LAILA);
    renderApp('/owner/earnings');
    const pending = await screen.findByRole('region', { name: 'مستحقة' });
    // 3 h × 20 = 60 rent × 40 % = 24, due before any return.
    expect(within(pending).getByText('KH-1009')).toBeTruthy();
    expect(within(pending).getByText('24 ل.س')).toBeTruthy();
    expect(screen.getByText('144 ل.س')).toBeTruthy(); // server pendingTotal: 120 + 24
  });

  it('/owner opens the earnings: no backend endpoint lists the units (OQ-52)', async () => {
    signInAs(LAILA);
    const { router } = renderApp('/owner');
    await waitFor(() => expect(currentPath(router)).toBe('/owner/earnings'));
    expect((await screen.findAllByText('120 ل.س')).length).toBeGreaterThan(0);
  });
});

describe('Earnings and payouts of technicians and owners (C59, C64)', () => {
  const payout = (type, recipientUserId, amount) =>
    db.insert('payments', {
      bookingId: null,
      recipientUserId,
      type,
      amount,
      createdByAdminId: 1,
      createdAt: mockClock.iso(),
    });

  it('«مستحقاتي» shows the server totals, the counts and each payout', async () => {
    db.update('technicianAssignments', 2, { paidAt: mockClock.iso() });
    payout('TECHNICIAN_PAYOUT', 5, 1200);
    payout('TECHNICIAN_PAYOUT', 6, 999); // مازن's, not shown to خالد
    signInAs(KHALED);
    renderApp('/technician/earnings');
    expect(await screen.findByRole('heading', { name: 'مستحقاتي' })).toBeTruthy();
    const payouts = await screen.findByRole('region', { name: 'الدفعات المستلمة' });
    expect(await within(payouts).findByText('1,200 ل.س')).toBeTruthy();
    expect(within(payouts).queryByText('999 ل.س')).toBeNull();
    // Request #2 (fee 2000 × 60 %) is completed and paid: the server sums 1,200 as paid.
    expect(screen.getByText('صُرف لك').closest('div').textContent).toContain('1,200');
  });

  it('with no payouts the technician sees an empty state', async () => {
    signInAs(MAZEN);
    renderApp('/technician/earnings');
    expect(await screen.findByText('لا دفعات بعد')).toBeTruthy();
  });

  it('the technician menu links to «مستحقاتي»', async () => {
    signInAs(KHALED);
    renderApp('/technician/visits');
    expect((await screen.findAllByRole('link', { name: 'مستحقاتي' })).length).toBeGreaterThan(0);
  });

  it('the owner sees the cash payouts received below the earnings', async () => {
    payout('OWNER_PAYOUT', 4, 360);
    signInAs(LAILA);
    renderApp('/owner/earnings');
    const payouts = await screen.findByRole('region', { name: 'الدفعات المستلمة' });
    expect(await within(payouts).findByText('360 ل.س')).toBeTruthy();
  });
});

describe('Role landing and access', () => {
  it('a technician signing in lands on the open requests', async () => {
    const { user, router } = renderApp('/login');
    await user.type(await screen.findByLabelText(/رقم الموبايل/), KHALED);
    await user.type(screen.getByLabelText(/^كلمة السر/), 'Khan1234');
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }));
    await waitFor(() => expect(currentPath(router)).toBe('/technician/requests'));
  });

  it('an owner cannot open the technician area (403)', async () => {
    signInAs(LAILA);
    const { router } = renderApp('/technician/requests');
    await waitFor(() => expect(currentPath(router)).toBe('/403'));
  });
});
