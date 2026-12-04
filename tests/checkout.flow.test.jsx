import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { mockClock } from '@/mocks/devState';
import { cartService } from '@/services/bookings.service';
import { EMPTY_DRAFT, useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { server } from './msw-server';
import { currentPath, renderApp, signInAs } from './renderApp';

// jsdom cannot render Leaflet: the picker is replaced by a button that sets a point.
vi.mock('@/components/delivery/LocationPicker', () => ({
  default: ({ onChange }) => (
    <button type="button" onClick={() => onChange({ lat: 33.52, lng: 36.276 })}>
      اختيار نقطة على الخريطة
    </button>
  ),
}));

/**
 * P4 acceptance criteria on the server cart («Khan API — Full», PM decision 2026-12-03).
 * Seed: مثقب (units 1, 2; hourly 15, daily 240, deposit 1000, technician 1500), مفك
 * كهربائي (unit 6; daily 160, deposit 600), package 1 «تركيب رفوف» (daily 350) = مثقب +
 * مفك. The mock prices every address at 5 km: max(3000, 5 × 500) = 3000 per trip.
 */
const SAMER = '0911111111';
const HADI = '0922222222';
const MINUTE = 60_000;

/** Fills the signed-in customer's server cart through the real service. */
async function fillCart(entries) {
  for (const e of entries) {
    if (e.kind === 'PACKAGE') await cartService.addPackage(e.id);
    else await cartService.addTool({ toolId: e.id });
  }
}

const setDraft = (patch) => useCartStore.setState({ draft: { ...EMPTY_DRAFT, ...patch } });
const next = (user) => user.click(screen.getByRole('button', { name: /^التالي/ }));

const requests = [];
const onRequest = async ({ request }) => {
  const path = new URL(request.url).pathname;
  if (/\/bookings\/(confirm|cart\/delivery)$/.test(path)) {
    requests.push({ path, method: request.method, body: await request.clone().json() });
  }
};
server.events.on('request:start', onRequest);
afterEach(() => {
  requests.length = 0;
});

describe('P4-1: the cart lives on the server, with a hold', () => {
  it('lists tools and packages from the server, with the hold countdown and the header count', async () => {
    signInAs(SAMER);
    await fillCart([
      { kind: 'TOOL', id: 1 },
      { kind: 'PACKAGE', id: 1 },
    ]);
    renderApp('/cart');
    expect(await screen.findByRole('link', { name: 'مثقب' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'تركيب رفوف' })).toBeTruthy();
    expect(screen.getByText('عنصران')).toBeTruthy();
    expect(screen.getByText(/ينتهي الحجز المؤقت بعد/)).toBeTruthy();
    expect(await screen.findByRole('link', { name: 'السلة: 2 عناصر' })).toBeTruthy();
    // Nothing about the cart is kept in the browser any more (R5).
    expect(
      JSON.parse(localStorage.getItem('khan:cart') ?? '{"state":{}}').state,
    ).not.toHaveProperty('items');
  });

  it('a visitor is asked to sign in to see a cart', async () => {
    renderApp('/cart');
    expect(await screen.findByText('سجّل الدخول لترى سلتك')).toBeTruthy();
    const links = screen.getAllByRole('link', { name: 'تسجيل الدخول' });
    expect(links.some((a) => a.getAttribute('href') === '/login?next=%2Fcart')).toBe(true);
  });

  it('removing a line goes to the server', async () => {
    signInAs(SAMER);
    await fillCart([{ kind: 'TOOL', id: 1 }]);
    const { user } = renderApp('/cart');
    await screen.findByRole('link', { name: 'مثقب' });
    await user.click(screen.getByRole('button', { name: /حذف/ }));
    expect(await screen.findByText('سلتك فارغة')).toBeTruthy();
    expect(db.table('carts')).toHaveLength(0);
  });

  it('removing one of two lines keeps the other (the server answers with its raw cart)', async () => {
    signInAs(SAMER);
    await fillCart([
      { kind: 'TOOL', id: 1 },
      { kind: 'TOOL', id: 1 },
    ]);
    const { user } = renderApp('/cart');
    await screen.findByText('عنصران');
    await user.click(screen.getAllByRole('button', { name: /حذف/ })[1]);
    expect(await screen.findByText('عنصر واحد')).toBeTruthy();
    // The removed row may still be leaving (exit animation); one row stays.
    await waitFor(() => expect(screen.getAllByRole('link', { name: 'مثقب' })).toHaveLength(1));
    expect(screen.queryByText('سلتك فارغة')).toBeNull();
  });

  it('when the hold lapses the copies go back and the cart is empty', async () => {
    signInAs(SAMER);
    await fillCart([{ kind: 'TOOL', id: 5 }]);
    mockClock.advance(6 * MINUTE);
    renderApp('/cart');
    expect(await screen.findByText('سلتك فارغة')).toBeTruthy();
  });

  it('a held copy cannot be taken by another customer (C9)', async () => {
    signInAs(SAMER);
    await fillCart([{ kind: 'TOOL', id: 5 }]);
    signInAs(HADI);
    await expect(cartService.addTool({ toolId: 5 })).rejects.toMatchObject({ status: 409 });
  });

  it('an incomplete package adds what is available, with a notice (C14)', async () => {
    signInAs(SAMER);
    db.update('toolUnits', 6, { status: 'MAINTENANCE' });
    const { notice, cart } = await cartService.addPackage(1);
    expect(notice).toMatch(/تركيب رفوف/);
    expect(cart.packages).toHaveLength(0);
    expect(cart.tools.map((t) => t.name)).toEqual(['مثقب']);
  });
});

describe('P4-2: coordinates only with DELIVERY or COLLECTION; fees before confirming', () => {
  it('PICKUP + SELF asks for no location', async () => {
    signInAs(SAMER);
    await fillCart([{ kind: 'TOOL', id: 1 }]);
    const { user } = renderApp('/checkout');
    await screen.findByRole('heading', { level: 2, name: 'التسليم والإرجاع' });
    expect(screen.queryByText('موقع التوصيل والاستلام')).toBeNull();
    await next(user);
    expect(
      await screen.findByRole('heading', { level: 2, name: 'الإيجار والخيارات' }),
    ).toBeTruthy();
  });

  it('DELIVERY requires a point and an address, then shows the server fee', async () => {
    signInAs(SAMER);
    await fillCart([{ kind: 'TOOL', id: 1 }]);
    const { user } = renderApp('/checkout');
    await screen.findByRole('heading', { level: 2, name: 'التسليم والإرجاع' });
    await user.click(screen.getByRole('radio', { name: /توصيل إلى موقعي/ }));
    expect(await screen.findByText('موقع التوصيل والاستلام')).toBeTruthy();

    await next(user);
    expect(await screen.findByText('حدّد موقعك على الخريطة.')).toBeTruthy();
    expect(screen.getByText('اكتب وصف العنوان.')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'اختيار نقطة على الخريطة' }));
    await user.type(screen.getByLabelText(/وصف العنوان/), 'المزرعة، بناء 12');
    await next(user);
    await screen.findByRole('heading', { level: 2, name: 'الإيجار والخيارات' });
    // The fee is the server's, shown before confirming (C52).
    const aside = screen.getByRole('heading', { level: 2, name: 'ملخص السلة' }).parentElement;
    expect(await within(aside).findByText('3,000 ل.س')).toBeTruthy();
  });
});

describe('P4-3: the four combinations reach the server cart (C50)', () => {
  it.each([
    ['PICKUP', 'SELF', false],
    ['DELIVERY', 'SELF', true],
    ['PICKUP', 'COLLECTION', true],
    ['DELIVERY', 'COLLECTION', true],
  ])('%s + %s', async (deliveryMethod, returnMethod, withLocation) => {
    signInAs(SAMER);
    await fillCart([{ kind: 'TOOL', id: 1 }]);
    setDraft({
      deliveryMethod,
      returnMethod,
      location: withLocation ? { lat: 33.52, lng: 36.276, addressText: 'المزرعة' } : null,
    });
    const { user } = renderApp('/checkout');
    await screen.findByRole('heading', { level: 2, name: 'التسليم والإرجاع' });
    await next(user);
    await screen.findByRole('heading', { level: 2, name: 'الإيجار والخيارات' });
    const sent = requests.find((r) => r.path.endsWith('/cart/delivery')).body;
    expect(sent).toMatchObject({ deliveryMethod, returnMethod });
    if (withLocation) {
      expect(sent).toMatchObject({ addressText: 'المزرعة', latitude: 33.52, longitude: 36.276 });
    } else {
      expect(sent).not.toHaveProperty('latitude');
    }
  });
});

describe('P4-7: confirming the cart creates a CONFIRMED booking (C20)', () => {
  it('sends type, duration and options only, then shows the code and the server rent total', async () => {
    signInAs(SAMER);
    await fillCart([
      { kind: 'TOOL', id: 1 },
      { kind: 'PACKAGE', id: 1 },
    ]);
    setDraft({ currentStep: 1 });
    const { user, router } = renderApp('/checkout');
    await screen.findByRole('heading', { level: 2, name: 'الإيجار والخيارات' });
    await next(user);
    await screen.findByRole('heading', { level: 2, name: 'المراجعة' });
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'تم تأكيد حجزك' })).toBeTruthy();
    const sent = requests.find((r) => r.path.endsWith('/confirm')).body;
    expect(sent).toEqual({
      rentalType: 'DAILY',
      duration: 1,
      withProtection: false,
      withTechnician: false,
    });
    const booking = db.table('bookings').at(-1);
    expect(booking).toMatchObject({ status: 'CONFIRMED', startTime: null });
    expect(currentPath(router)).toBe(`/booking/${booking.id}/confirmed`);
    expect(screen.getByText(booking.code)).toBeTruthy();
    // One day: 240 drill + 350 package, as the server computed it.
    expect(screen.getByText('590 ل.س')).toBeTruthy();
    expect(screen.getByText('يبدأ الوقت عند التسليم.')).toBeTruthy();
    expect(db.table('carts')).toHaveLength(0);
    expect(useCartStore.getState().draft).toEqual({ ...EMPTY_DRAFT });
  });

  it('hourly with the technician → HOURLY is sent and an OPEN request is created (C16)', async () => {
    signInAs(SAMER);
    await fillCart([{ kind: 'TOOL', id: 1 }]);
    setDraft({ rentalType: 'HOUR', duration: 3, technicianRequested: true, currentStep: 2 });
    const { user } = renderApp('/checkout');
    await user.click(await screen.findByRole('button', { name: 'تأكيد الحجز' }));
    await screen.findByRole('heading', { level: 1, name: 'تم تأكيد حجزك' });
    expect(requests.find((r) => r.path.endsWith('/confirm')).body).toMatchObject({
      rentalType: 'HOURLY',
      duration: 3,
      withTechnician: true,
    });
    const booking = db.table('bookings').at(-1);
    expect(booking).toMatchObject({ rentalType: 'HOUR', duration: 3, rentalTotal: 45 });
    expect(db.find('technicianAssignments', (t) => t.bookingId === booking.id)).toMatchObject({
      status: 'OPEN',
      technicianId: null,
      technicianFee: 1500,
    });
  });
});

describe('P4-8: the server changed the cart while confirming (409, 1.5)', () => {
  it('shows what changed and the new cart; confirming again works', async () => {
    signInAs(SAMER);
    await fillCart([
      { kind: 'TOOL', id: 1 },
      { kind: 'TOOL', id: 5 },
    ]);
    setDraft({ currentStep: 2 });
    const { user } = renderApp('/checkout');
    const confirm = await screen.findByRole('button', { name: 'تأكيد الحجز' });
    db.update('toolUnits', 6, { status: 'MAINTENANCE' });
    await user.click(confirm);
    const alert = await screen.findByRole('alert', { name: 'تغيّرت سلتك قبل التأكيد' });
    expect(alert.textContent).toMatch(/مفك كهربائي/);
    expect(screen.queryByText(/مثقب، مفك كهربائي/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'تم تأكيد حجزك' })).toBeTruthy();
  });
});

describe('Checkout guards', () => {
  it('an admin cannot check out (C68 customer features only)', async () => {
    signInAs('0900000000');
    const { router } = renderApp('/checkout');
    await waitFor(() => expect(currentPath(router)).toBe('/403'));
  });

  it('an empty cart has nothing to check out', async () => {
    signInAs(SAMER);
    renderApp('/checkout');
    expect(await screen.findByText('سلتك فارغة')).toBeTruthy();
  });

  it('a zero duration blocks the rental step', async () => {
    signInAs(SAMER);
    await fillCart([{ kind: 'TOOL', id: 1 }]);
    setDraft({ currentStep: 1, duration: 0 });
    const { user } = renderApp('/checkout');
    await screen.findByRole('heading', { level: 2, name: 'الإيجار والخيارات' });
    await next(user);
    expect(await screen.findByText('المدة عدد صحيح من 1 فأكثر.')).toBeTruthy();
    expect(useAuthStore.getState().token).toBeTruthy();
  });
});
