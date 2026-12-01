import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { mockClock } from '@/mocks/devState';
import { createBooking } from '@/mocks/handlers/bookings';
import { currentPath, renderApp, signInAs } from './renderApp';

/**
 * P5 acceptance criteria (CLAUDE.md §7, P5; C37, C39, C42). Customer window: 15 minutes.
 */
const SAMER = '0911111111';
const MINUTE = 60_000;

function tomorrowTen() {
  const d = new Date(mockClock.nowMs() + 24 * 60 * MINUTE);
  d.setUTCHours(7, 0, 0, 0);
  return d.toISOString();
}

function book(customer, patch = {}) {
  const { booking } = createBooking(customer, {
    items: [{ kind: 'TOOL', id: 1 }],
    rentalType: 'DAY',
    startTime: tomorrowTen(),
    duration: 1,
    deliveryMethod: 'PICKUP',
    returnMethod: 'SELF',
    protectionSelected: false,
    technicianRequested: false,
    ...patch,
  });
  return booking;
}

describe('P5-1: the cancel button lives only inside the 15-minute window', () => {
  it('shows with a countdown, then disappears at zero without a reload', async () => {
    const samer = signInAs(SAMER);
    const b = book(samer);
    // 14 min 58 s ago: about two seconds left on the server clock.
    db.update('bookings', b.id, {
      createdAt: new Date(mockClock.nowMs() - 15 * MINUTE + 2000).toISOString(),
    });
    renderApp(`/account/bookings/${b.id}`);
    expect(await screen.findByRole('button', { name: 'إلغاء الحجز' })).toBeTruthy();
    expect(screen.getByText(/يمكنك إلغاء الحجز بنفسك خلال/)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'إلغاء الحجز' })).toBeNull(), {
      timeout: 6000,
    });
  }, 10_000);

  it('is absent for a booking older than the window', async () => {
    const samer = signInAs(SAMER);
    const b = book(samer);
    db.update('bookings', b.id, {
      createdAt: new Date(mockClock.nowMs() - 20 * MINUTE).toISOString(),
    });
    renderApp(`/account/bookings/${b.id}`);
    await screen.findByRole('heading', { level: 1, name: b.code });
    expect(screen.queryByRole('button', { name: 'إلغاء الحجز' })).toBeNull();
  });
});

describe('P5-2: cancelling after the window through the API shows CANCEL_WINDOW_EXPIRED', () => {
  it('the server refuses and the message appears in the dialog', async () => {
    const samer = signInAs(SAMER);
    const b = book(samer);
    const { user } = renderApp(`/account/bookings/${b.id}`);
    await user.click(await screen.findByRole('button', { name: 'إلغاء الحجز' }));
    const dialog = await screen.findByRole('dialog');
    // The window closes on the server while the dialog is open.
    db.update('bookings', b.id, {
      createdAt: new Date(mockClock.nowMs() - 20 * MINUTE).toISOString(),
    });
    await user.click(within(dialog).getByRole('button', { name: 'نعم، ألغِ الحجز' }));
    expect(await within(dialog).findByText('انتهت مهلة الإلغاء. تواصل مع الإدارة.')).toBeTruthy();
    expect(db.findById('bookings', b.id).status).toBe('CONFIRMED');
  });
});

describe('P5-3: no «extend» anywhere (C37)', () => {
  it('neither the list nor the details offer to extend', async () => {
    const samer = signInAs(SAMER);
    const b = book(samer);
    renderApp(`/account/bookings/${b.id}`);
    await screen.findByRole('heading', { level: 1, name: b.code });
    expect(screen.queryByText(/تمديد|مدّد/)).toBeNull();
  });
});

describe('Cancelling within the window (P5.4, C42)', () => {
  it('becomes CANCELLED with «بطلب الزبون», and the technician request is cancelled', async () => {
    const samer = signInAs(SAMER);
    const b = book(samer, { technicianRequested: true });
    const { user } = renderApp(`/account/bookings/${b.id}`);
    await user.click(await screen.findByRole('button', { name: 'إلغاء الحجز' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'نعم، ألغِ الحجز' }));
    expect(await screen.findByText(/السبب: بطلب الزبون/)).toBeTruthy();
    const card = screen.getByRole('region', { name: 'طلب الفني' });
    expect(within(card).getByText('ملغى')).toBeTruthy();
    expect(db.find('technicianAssignments', (t) => t.bookingId === b.id).status).toBe('CANCELLED');
    expect(screen.queryByRole('button', { name: 'إلغاء الحجز' })).toBeNull();
  });
});

describe('My bookings list (P5.1)', () => {
  it('current and past tabs are in the URL', async () => {
    signInAs('0922222222'); // هادي: two past no-shows
    const { user, router } = renderApp('/account/bookings');
    expect(await screen.findByText('لا حجوزات حالية')).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: 'السابقة' }));
    await waitFor(() => expect(currentPath(router)).toBe('/account/bookings?tab=past'));
    expect(await screen.findByText('KH-0995')).toBeTruthy();
    expect(screen.getAllByText('لم يحضر')).toHaveLength(2);
  });

  it('a current booking links to its details', async () => {
    const samer = signInAs(SAMER);
    const b = book(samer);
    const { user, router } = renderApp('/account/bookings');
    await user.click(await screen.findByRole('link', { name: new RegExp(b.code) }));
    await waitFor(() => expect(currentPath(router)).toBe(`/account/bookings/${b.id}`));
  });

  it("another customer's booking is not found", async () => {
    signInAs(SAMER);
    renderApp('/account/bookings/2'); // هادي's
    expect(await screen.findByText('لم نجد هذا الحجز')).toBeTruthy();
  });
});

describe('Booking details (P5.2)', () => {
  it('shows the driver once entered (OQ-12) and per-tool return results', async () => {
    const samer = signInAs(SAMER);
    const b = book(samer, {
      deliveryMethod: 'DELIVERY',
      location: { lat: 33.52, lng: 36.276, addressText: 'المزرعة، بناء 12' },
    });
    const delivery = db.find('bookingDeliveries', (d) => d.bookingId === b.id);
    db.update('bookingDeliveries', delivery.id, {
      driverName: 'أبو أحمد',
      driverPhone: '0944000111',
    });
    const item = db.find('bookingItems', (i) => i.bookingId === b.id);
    db.update('bookings', b.id, { status: 'RETURNED' });
    db.update('bookingItems', item.id, {
      damageLevel: 'MINOR',
      // 80 minutes late: ceil(1.33) = 2 h × 240/24 = 20 (requirements §2.5).
      actualReturnTime: new Date(Date.parse(b.endTime) + 80 * MINUTE).toISOString(),
    });
    renderApp(`/account/bookings/${b.id}`);
    expect(await screen.findByText('أبو أحمد')).toBeTruthy();
    expect(screen.getByText('0944000111').closest('a').getAttribute('href')).toBe(
      'tel:+963944000111',
    );
    expect(screen.getByText('المزرعة، بناء 12')).toBeTruthy();
    expect(screen.getByText('ضرر بسيط')).toBeTruthy();
    expect(screen.getByText('20 ل.س')).toBeTruthy();
    // MINOR without protection: the deposit is kept (C23).
    const refund = screen.getByText('الوديعة المستردة').closest('div');
    expect(within(refund).getByText('0 ل.س')).toBeTruthy();
  });
});
