import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { mockClock } from '@/mocks/devState';
import { createBooking } from '@/mocks/handlers/bookings';
import { EMPTY_DRAFT, useCartStore } from '@/store/cartStore';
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
 * P4 acceptance criteria (CLAUDE.md §7, P4). Seed: مثقب (2 units, daily 240, deposit 1000,
 * protection 50), مفك كهربائي (1 unit, daily 160), package 1 «تركيب رفوف» (daily 350) =
 * مثقب + مفك. HQ at 33.5102, 36.2913; pricePerKm 500, minimumDeliveryFee 3000.
 */
const SAMER = '0911111111';
const HOUR = 3_600_000;

function tomorrowTen() {
  const d = new Date(mockClock.nowMs() + 24 * HOUR);
  d.setUTCHours(7, 0, 0, 0);
  return d.toISOString();
}

function seedCart(items, draft = {}) {
  useCartStore.setState({
    items,
    draft: { ...EMPTY_DRAFT, startTime: tomorrowTen(), ...draft },
  });
}

/** Locks a unit for [start, end) with a CONFIRMED booking of another customer. */
function lockUnit(unitId, toolId, startMs, endMs) {
  const id = db.nextId('bookings');
  db.insert('bookings', {
    id,
    code: `KH-T${id}`,
    customerId: 3,
    status: 'CONFIRMED',
    rentalType: 'HOUR',
    startTime: new Date(startMs).toISOString(),
    endTime: new Date(endMs).toISOString(),
    deliveryMethod: 'PICKUP',
    returnMethod: 'SELF',
    cancelledAt: null,
    cancelReason: null,
    cancelledByUserId: null,
    createdAt: mockClock.iso(),
  });
  db.insert('bookingItems', {
    bookingId: id,
    toolId,
    toolUnitId: unitId,
    packageId: null,
    hourlyPriceAtBooking: 10,
    dailyPriceAtBooking: 160,
    priceAtBooking: 10,
    depositAmountAtBooking: 600,
    protectionFeeAtBooking: 0,
    damageLevel: null,
    actualReturnTime: null,
  });
}

const next = (user) => user.click(screen.getByRole('button', { name: /^التالي/ }));

async function openReview(user) {
  await screen.findByRole('heading', { level: 2, name: 'الموعد' });
  await next(user);
  await screen.findByRole('heading', { level: 2, name: 'التسليم والإرجاع' });
  await next(user);
  await screen.findByRole('heading', { level: 2, name: 'الخيارات' });
  await next(user);
  await screen.findByRole('heading', { level: 2, name: 'المراجعة' });
}

const requests = [];
const onRequest = async ({ request }) => {
  if (request.method === 'POST' && /\/bookings(\/quote)?$/.test(new URL(request.url).pathname)) {
    requests.push({ path: new URL(request.url).pathname, body: await request.clone().json() });
  }
};
server.events.on('request:start', onRequest);
afterEach(() => {
  requests.length = 0;
});

describe('P4-1: the cart holds tools and packages, and survives a restart', () => {
  it('lists both kinds and persists to localStorage', async () => {
    useCartStore.getState().add({ kind: 'TOOL', id: 1 });
    useCartStore.getState().add({ kind: 'PACKAGE', id: 1 });
    renderApp('/cart');
    expect(await screen.findByRole('link', { name: 'مثقب' })).toBeTruthy();
    expect(await screen.findByRole('link', { name: 'تركيب رفوف' })).toBeTruthy();
    expect(screen.getByText('عنصران')).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem('khan:cart'));
    expect(saved.state.items).toEqual([
      { kind: 'TOOL', id: 1 },
      { kind: 'PACKAGE', id: 1 },
    ]);
  });

  it('a visitor continuing to checkout signs in first and comes back', async () => {
    useCartStore.getState().add({ kind: 'TOOL', id: 1 });
    const { user, router } = renderApp('/cart');
    await user.click(await screen.findByRole('button', { name: 'متابعة الحجز' }));
    await waitFor(() => expect(currentPath(router)).toBe('/login?next=%2Fcheckout'));
  });

  it('the header shows the number of cart lines', async () => {
    useCartStore.getState().add({ kind: 'TOOL', id: 1 });
    useCartStore.getState().add({ kind: 'TOOL', id: 5 });
    renderApp('/tools');
    expect(await screen.findByRole('link', { name: 'السلة: 2 عناصر' })).toBeTruthy();
  });
});

describe('P4-2: coordinates only with DELIVERY or COLLECTION; fees before submission', () => {
  it('PICKUP + SELF asks for no location', async () => {
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 1 }], { currentStep: 1 });
    const { user: u } = renderApp('/checkout');
    await screen.findByRole('heading', { level: 2, name: 'التسليم والإرجاع' });
    expect(screen.queryByText('موقع التوصيل والاستلام')).toBeNull();
    await next(u);
    expect(await screen.findByRole('heading', { level: 2, name: 'الخيارات' })).toBeTruthy();
  });

  it('DELIVERY requires a point and an address, then shows the fee from the server', async () => {
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 1 }], { currentStep: 1 });
    const { user: u } = renderApp('/checkout');
    await screen.findByRole('heading', { level: 2, name: 'التسليم والإرجاع' });
    await u.click(screen.getByRole('radio', { name: /توصيل إلى موقعي/ }));
    expect(await screen.findByText('موقع التوصيل والاستلام')).toBeTruthy();

    await next(u);
    expect(await screen.findByText('حدّد موقعك على الخريطة.')).toBeTruthy();
    expect(screen.getByText('اكتب وصف العنوان.')).toBeTruthy();

    await u.click(await screen.findByRole('button', { name: 'اختيار نقطة على الخريطة' }));
    await u.type(screen.getByLabelText(/وصف العنوان/), 'المزرعة، بناء 12');
    // 1.8 km × 500 = 900 → minimum 3000 (C47), shown before submitting (C52).
    const deliveryCard = screen.getByRole('radio', { name: /توصيل إلى موقعي/ }).closest('label');
    expect(await within(deliveryCard).findByText('3,000 ل.س', {}, { timeout: 3000 })).toBeTruthy();
    await next(u);
    expect(await screen.findByRole('heading', { level: 2, name: 'الخيارات' })).toBeTruthy();
  });
});

describe('P4-3: the four combinations send the right values (C50)', () => {
  it.each([
    ['PICKUP', 'SELF', false],
    ['DELIVERY', 'SELF', true],
    ['PICKUP', 'COLLECTION', true],
    ['DELIVERY', 'COLLECTION', true],
  ])('%s + %s', async (deliveryMethod, returnMethod, withLocation) => {
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 1 }], {
      deliveryMethod,
      returnMethod,
      location: withLocation ? { lat: 33.52, lng: 36.276, addressText: 'المزرعة' } : null,
      currentStep: 3,
    });
    const { user: u } = renderApp('/checkout');
    const confirm = await screen.findByRole('button', { name: 'تأكيد الحجز' });
    await waitFor(() => expect(confirm.disabled).toBe(false), { timeout: 3000 });
    await u.click(confirm);
    await screen.findByRole('heading', { level: 1, name: 'تم تأكيد حجزك' });
    const sent = requests.find((r) => r.path.endsWith('/bookings')).body;
    expect(sent).toMatchObject({ deliveryMethod, returnMethod });
    if (withLocation) {
      expect(sent.location).toEqual({ lat: 33.52, lng: 36.276, addressText: 'المزرعة' });
    } else {
      expect(sent.location).toBeUndefined();
    }
    // No amount ever leaves the browser (R3).
    expect(JSON.stringify(sent)).not.toMatch(/price|amount|total|fee/i);
  });
});

describe('P4-4 and P4-5: availability with the 2-hour buffer, and package split', () => {
  it('a tool booked within the buffer shows «غير متاح» and blocks confirmation', async () => {
    const start = Date.parse(tomorrowTen());
    // The only screwdriver unit is busy until 1 h before our start (buffer is 2 h, C34).
    lockUnit(6, 5, start - 5 * HOUR, start - HOUR);
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 5 }], { currentStep: 3 });
    renderApp('/checkout');
    expect(await screen.findByText('عنصر غير متاح في موعدك', {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'تأكيد الحجز' }).disabled).toBe(true);
  });

  it('outside the buffer the same tool is available', async () => {
    const start = Date.parse(tomorrowTen());
    lockUnit(6, 5, start - 6 * HOUR, start - 2 * HOUR - 1);
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 5 }], { currentStep: 3 });
    renderApp('/checkout');
    const confirm = await screen.findByRole('button', { name: 'تأكيد الحجز' });
    await waitFor(() => expect(confirm.disabled).toBe(false), { timeout: 3000 });
    expect(screen.queryByText('عنصر غير متاح في موعدك')).toBeNull();
  });

  it('a package with an unavailable tool is split, with the explanation (C14)', async () => {
    const start = Date.parse(tomorrowTen());
    lockUnit(6, 5, start, start + 24 * HOUR);
    signInAs(SAMER);
    seedCart([{ kind: 'PACKAGE', id: 1 }], { currentStep: 3 });
    const { user: u } = renderApp('/checkout');
    expect(
      await screen.findByText(/باقة تركيب رفوف: حُسبت أدوات مفردة/, {}, { timeout: 3000 }),
    ).toBeTruthy();
    expect(screen.getByText('من باقة تركيب رفوف، بسعرها المنفرد')).toBeTruthy();
    // Removing the unavailable line removes its package from the cart.
    await u.click(screen.getByRole('button', { name: 'حذف الباقة من السلة' }));
    expect(useCartStore.getState().items).toEqual([]);
  });
});

describe('P4-6: the screen shows the server figures verbatim', () => {
  it('a changed price in the mock server changes every figure shown', async () => {
    db.update('tools', 1, { dailyPrice: 241, depositAmount: 1003 });
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 1 }], { currentStep: 3 });
    renderApp('/checkout');
    const breakdown = await screen.findByRole(
      'region',
      { name: 'تفاصيل السعر' },
      { timeout: 3000 },
    );
    expect(within(breakdown).getByText('241 ل.س')).toBeTruthy();
    expect(within(breakdown).getByText('1,003 ل.س')).toBeTruthy();
    // grandTotal 1244 is shown exact; the cash due is rounded by the server to 1245 (C33).
    expect(within(breakdown).getByText('1,244 ل.س')).toBeTruthy();
    expect(within(breakdown).getByText('1,245 ل.س')).toBeTruthy();
  });
});

describe('P4-7: the booking is CONFIRMED at once (C20)', () => {
  it('confirms, empties the cart, and shows the code, the cash due and the cancel countdown', async () => {
    signInAs(SAMER);
    seedCart([
      { kind: 'TOOL', id: 1 },
      { kind: 'PACKAGE', id: 1 },
    ]);
    const { user: u, router } = renderApp('/checkout');
    await openReview(u);
    const confirm = screen.getByRole('button', { name: 'تأكيد الحجز' });
    await waitFor(() => expect(confirm.disabled).toBe(false), { timeout: 3000 });
    await u.click(confirm);

    expect(await screen.findByRole('heading', { level: 1, name: 'تم تأكيد حجزك' })).toBeTruthy();
    const booking = db.table('bookings').at(-1);
    expect(booking.status).toBe('CONFIRMED');
    expect(currentPath(router)).toBe(`/booking/${booking.id}/confirmed`);
    expect(screen.getByText(booking.code)).toBeTruthy();
    // One day: 240 drill + 350 package + 2600 deposits = 3190.
    expect(screen.getByText('3,190 ل.س')).toBeTruthy();
    expect(screen.getByText(/يمكنك إلغاء الحجز من «حجوزاتي» خلال/)).toBeTruthy();
    expect(useCartStore.getState().items).toEqual([]);
    expect(useCartStore.getState().draft.startTime).toBeNull();
  });

  it('technician requested → an OPEN request is created with the booking (C16)', async () => {
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 1 }], { technicianRequested: true, currentStep: 3 });
    const { user: u } = renderApp('/checkout');
    const confirm = await screen.findByRole('button', { name: 'تأكيد الحجز' });
    await waitFor(() => expect(confirm.disabled).toBe(false), { timeout: 3000 });
    await u.click(confirm);
    await screen.findByRole('heading', { level: 1, name: 'تم تأكيد حجزك' });
    const booking = db.table('bookings').at(-1);
    const request = db.find('technicianAssignments', (t) => t.bookingId === booking.id);
    expect(request).toMatchObject({ status: 'OPEN', technicianId: null, technicianFee: 1500 });
  });
});

describe('P4-8: two customers, same tool, same moment (C9)', () => {
  it('the mock server lets exactly one through', () => {
    const input = {
      items: [{ kind: 'TOOL', id: 5 }],
      rentalType: 'DAY',
      startTime: tomorrowTen(),
      duration: 1,
      deliveryMethod: 'PICKUP',
      returnMethod: 'SELF',
      protectionSelected: false,
      technicianRequested: false,
    };
    const samer = db.findById('users', 2);
    const hadi = db.findById('users', 3);
    const results = [createBooking(samer, input), createBooking(hadi, input)];
    expect(results.filter((r) => r.booking)).toHaveLength(1);
    expect(results.find((r) => r.error).error.code).toBe('ITEM_UNAVAILABLE');
  });

  it('the loser sees ITEM_UNAVAILABLE in place, with a refreshed quote', async () => {
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 5 }], { currentStep: 3 });
    const { user: u } = renderApp('/checkout');
    const confirm = await screen.findByRole('button', { name: 'تأكيد الحجز' });
    await waitFor(() => expect(confirm.disabled).toBe(false), { timeout: 3000 });
    // Another customer takes the only unit between the quote and the submission.
    const start = Date.parse(tomorrowTen());
    lockUnit(6, 5, start, start + 24 * HOUR);
    await u.click(confirm);
    expect(await screen.findByText('تغيّر التوافر')).toBeTruthy();
    expect(await screen.findByText('عنصر غير متاح في موعدك', {}, { timeout: 3000 })).toBeTruthy();
    expect(useCartStore.getState().items).toHaveLength(1);
  });
});

describe('Checkout guards and the schedule step', () => {
  it('an admin cannot check out (C68 customer features only)', async () => {
    signInAs('0900000000');
    seedCart([{ kind: 'TOOL', id: 1 }]);
    const { router } = renderApp('/checkout');
    await waitFor(() => expect(currentPath(router)).toBe('/403'));
  });

  it('a start in the past is refused by the server and shown on the schedule step', async () => {
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 1 }], {
      startTime: new Date(mockClock.nowMs() - HOUR).toISOString(),
    });
    renderApp('/checkout');
    expect(
      await screen.findByText('الموعد قريب جداً أو في الماضي.', {}, { timeout: 3000 }),
    ).toBeTruthy();
  });

  it('shows the end time computed by the server', async () => {
    signInAs(SAMER);
    seedCart([{ kind: 'TOOL', id: 1 }], { duration: 3 });
    renderApp('/checkout');
    expect(await screen.findByText(/^إلى /, {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.getByText(/^3 أيام/)).toBeTruthy();
  });
});
