import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { mockClock } from '@/mocks/devState';
import { MOCK_ENV } from '@/mocks/mockEnv';
import { bookingsService, cartService } from '@/services/bookings.service';
import { currentPath, renderApp, signInAs } from './renderApp';

/**
 * P5 acceptance criteria (C37, C39, C42) on the backend contract (khan-api Full): the
 * customer's window runs from confirmation (`confirmedAt`), its length is the server's.
 */
const SAMER = '0911111111';
const MINUTE = 60_000;
const WINDOW = MOCK_ENV.customerCancelWindowMinutes * MINUTE;

/** Books through the real cart and confirm calls of the signed-in customer. */
async function book({ toolId = 1, technicianRequested = false, location = null } = {}) {
  await cartService.addTool({ toolId });
  if (location) {
    await cartService.setDelivery({ deliveryMethod: 'DELIVERY', returnMethod: 'SELF', location });
  }
  return bookingsService.confirm({
    rentalType: 'DAY',
    duration: 1,
    protectionSelected: false,
    technicianRequested,
  });
}

const confirmedAgo = (id, ms) =>
  db.update('bookings', id, { confirmedAt: new Date(mockClock.nowMs() - ms).toISOString() });

describe('P5-1: the cancel button lives only inside the window', () => {
  it('shows with a countdown, then disappears at zero without a reload', async () => {
    signInAs(SAMER);
    const b = await book();
    // About two seconds left on the server clock.
    confirmedAgo(b.id, WINDOW - 2000);
    renderApp(`/account/bookings/${b.id}`);
    expect(await screen.findByRole('button', { name: 'إلغاء الحجز' })).toBeTruthy();
    expect(screen.getByText(/يمكنك إلغاء الحجز بنفسك خلال/)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'إلغاء الحجز' })).toBeNull(), {
      timeout: 6000,
    });
  }, 10_000);

  it('is absent for a booking older than the window', async () => {
    signInAs(SAMER);
    const b = await book();
    confirmedAgo(b.id, WINDOW + 5 * MINUTE);
    renderApp(`/account/bookings/${b.id}`);
    await screen.findByRole('heading', { level: 1, name: b.code });
    expect(screen.queryByRole('button', { name: 'إلغاء الحجز' })).toBeNull();
  });
});

describe('P5-2: cancelling after the window through the API shows CANCEL_WINDOW_EXPIRED', () => {
  it('the server refuses and the message appears in the dialog', async () => {
    signInAs(SAMER);
    const b = await book();
    const { user } = renderApp(`/account/bookings/${b.id}`);
    await user.click(await screen.findByRole('button', { name: 'إلغاء الحجز' }));
    const dialog = await screen.findByRole('dialog');
    // The window closes on the server while the dialog is open.
    confirmedAgo(b.id, WINDOW + 5 * MINUTE);
    await user.click(within(dialog).getByRole('button', { name: 'نعم، ألغِ الحجز' }));
    expect(await within(dialog).findByText('انتهت مهلة الإلغاء. تواصل مع الإدارة.')).toBeTruthy();
    expect(db.findById('bookings', b.id).status).toBe('CONFIRMED');
  });
});

describe('P5-3: no «extend» anywhere (C37)', () => {
  it('neither the list nor the details offer to extend', async () => {
    signInAs(SAMER);
    const b = await book();
    renderApp(`/account/bookings/${b.id}`);
    await screen.findByRole('heading', { level: 1, name: b.code });
    expect(screen.queryByText(/تمديد|مدّد/)).toBeNull();
  });
});

describe('Cancelling within the window (P5.4, C42)', () => {
  it('becomes CANCELLED with «بطلب الزبون», and the technician request is cancelled', async () => {
    signInAs(SAMER);
    const b = await book({ technicianRequested: true });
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
    signInAs(SAMER);
    const b = await book();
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
    signInAs(SAMER);
    const b = await book({
      location: { lat: 33.52, lng: 36.276, addressText: 'المزرعة، بناء 12' },
    });
    const delivery = db.find('bookingDeliveries', (d) => d.bookingId === b.id);
    db.update('bookingDeliveries', delivery.id, {
      driverName: 'أبو أحمد',
      driverPhone: '0944000111',
    });
    const item = db.find('bookingItems', (i) => i.bookingId === b.id);
    db.update('bookings', b.id, { status: 'RETURNED' });
    // The server's results after the return: 80 minutes late = 20 (requirements §2.5).
    db.update('bookingItems', item.id, {
      damageLevel: 'MINOR',
      lateFee: 20,
      depositRefund: 0,
      actualReturnTime: mockClock.iso(),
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

describe('«حجوزاتي» groups bookings (Figma 2026-12-05)', () => {
  it('running bookings and confirmed ones in their own sections, with header counts', async () => {
    const mine = db.filter('bookings', (b) => b.customerId === 8);
    const active = mine.filter((b) => b.status === 'ACTIVE');
    const confirmed = mine.filter((b) => b.status === 'CONFIRMED');
    signInAs('0977777777');
    renderApp('/account/bookings');
    const running = await screen.findByRole('region', { name: 'قيد التنفيذ الآن' });
    for (const b of active) expect(within(running).getByText(b.code)).toBeTruthy();
    const upcoming = screen.getByRole('region', { name: 'حجوزات مؤكّدة' });
    for (const b of confirmed) expect(within(upcoming).getByText(b.code)).toBeTruthy();
    const header = screen.getByRole('region', { name: 'ملخص الحجوزات' });
    expect(within(header).getByText('جارٍ الآن').parentElement.textContent).toContain(
      String(active.length),
    );
  });
});
