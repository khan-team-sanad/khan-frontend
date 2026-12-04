import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import { MOCK_ENV } from '../mockEnv';
import { roundTo5 } from '../rules/money';
import { bookingCode, settingValue } from '../rules/booking';
import { authenticate, readJson } from './guard';
import { API, error, json, withMockBehaviour } from './respond';

/**
 * The customer's server cart and bookings on the BACKEND's contract («Khan API — Full» and
 * FRONTEND_BREAKING_CHANGES, 2026-12-03; real samples in docs/reports/samples/). Every
 * success is wrapped { success: true, data }. There is no start time: a booking locks its
 * units from confirmation until return, and the rental clock starts at handover.
 * Money is computed here only because this is the mock backend (R3 allows src/mocks).
 */
const CUSTOMERS = ['CUSTOMER', 'OWNER', 'TECHNICIAN'];
const LOCKING = new Set(['CONFIRMED', 'ACTIVE']);
const HOLD_MS = MOCK_ENV.cartHoldMinutes * 60_000;

const ok = (data, status = 200) => json({ success: true, data }, { status });
const now = () => mockClock.nowMs();
const iso = (ms) => new Date(ms).toISOString();

function customer(request) {
  return authenticate(request, CUSTOMERS);
}

// ── Holds and availability ──────────────────────────────────────────────────────────────
function liveCart(userId) {
  const cart = db.find('carts', (c) => c.customerId === userId);
  if (!cart) return null;
  if (Date.parse(cart.expiresAt) <= now()) {
    db.remove('carts', (c) => c.id === cart.id); // the hold lapsed: copies go back
    return null;
  }
  return cart;
}

/** Units held by any live cart except `exceptCartId`, or locked by a booking. */
function busyUnitIds(exceptCartId) {
  const held = db
    .table('carts')
    .filter((c) => c.id !== exceptCartId && Date.parse(c.expiresAt) > now())
    .flatMap((c) => c.items.map((i) => i.unitId));
  const booked = db
    .table('bookingItems')
    .filter((bi) => LOCKING.has(db.findById('bookings', bi.bookingId)?.status))
    .map((bi) => bi.toolUnitId);
  return new Set([...held, ...booked]);
}

/** A free AVAILABLE unit of the tool (company units only for packages, C12). */
function freeUnit(toolId, cart, { companyOnly = false } = {}) {
  const busy = busyUnitIds(cart?.id);
  const mine = new Set((cart?.items ?? []).map((i) => i.unitId));
  return (
    db
      .filter('toolUnits', (u) => u.toolId === toolId && u.status === 'AVAILABLE')
      .filter((u) => !companyOnly || !u.ownerId)
      .find((u) => !busy.has(u.id) && !mine.has(u.id)) ?? null
  );
}

function newCart(userId) {
  return db.insert('carts', {
    customerId: userId,
    expiresAt: iso(now() + HOLD_MS),
    deliveryMethod: 'PICKUP',
    returnMethod: 'SELF',
    delivery: null,
    items: [],
    packageIds: [],
    nextItemId: 1,
  });
}

/** Any change renews the hold (the server's CART_HOLD_MINUTES). */
function saveCart(cart, patch) {
  return db.update('carts', cart.id, { ...patch, expiresAt: iso(now() + HOLD_MS) });
}

// ── Views (the backend's shape) ─────────────────────────────────────────────────────────
const imagesOf = (toolId) =>
  db
    .filter('toolImages', (i) => i.toolId === toolId)
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))
    .slice(0, 1)
    .map((i) => ({ id: i.id, imageUrl: i.imageUrl }));

const toolRef = (t) => ({
  id: t.id,
  name: t.name,
  images: imagesOf(t.id),
  technicianFee: t.technicianFee ?? 0,
});

function deliveryFees(cart) {
  if (!cart.delivery) return { deliveryFee: 0, collectionFee: 0 };
  const km = 5; // the mock prices every address at 5 km
  const fee = Math.max(
    settingValue(db, 'MINIMUM_DELIVERY_FEE'),
    km * settingValue(db, 'PRICE_PER_KM'),
  );
  return {
    deliveryFee: cart.deliveryMethod === 'DELIVERY' ? roundTo5(fee) : 0,
    collectionFee: cart.returnMethod === 'COLLECTION' ? roundTo5(fee) : 0,
  };
}

function cartView(cart) {
  const lines = cart.items.map((i) => {
    const t = db.findById('tools', i.toolId);
    return {
      id: i.id,
      packageId: i.packageId ?? null,
      hourlyPriceAtBooking: t.hourlyPrice,
      dailyPriceAtBooking: t.dailyPrice,
      depositAmountAtBooking: t.depositAmount,
      tool: toolRef(t),
    };
  });
  const packages = cart.packageIds
    .map((id) => db.findById('packages', id))
    .filter(Boolean)
    .map((p) => ({
      packageId: p.id,
      package: { id: p.id, name: p.name },
      hourlyPriceAtBooking: p.hourlyPrice,
      dailyPriceAtBooking: p.dailyPrice,
    }));
  const loose = lines.filter((l) => !l.packageId);
  const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0);
  const tools = cart.items.map((i) => db.findById('tools', i.toolId));
  const unsupported = tools.filter((t) => !(t.technicianFee > 0));
  const fees = deliveryFees(cart);
  return {
    id: cart.id,
    expiresAt: cart.expiresAt,
    hold: {
      expiresAt: cart.expiresAt,
      message: 'نحجز لك هذه الأدوات لدقائق. أكّد قبل انتهاء الوقت.',
    },
    deliveryMethod: cart.deliveryMethod,
    returnMethod: cart.returnMethod,
    delivery: cart.delivery
      ? {
          addressText: cart.delivery.addressText,
          latitude: cart.delivery.lat,
          longitude: cart.delivery.lng,
          ...fees,
        }
      : null,
    bookingPackages: packages,
    bookingItems: lines,
    summary: {
      perHour:
        sum(loose, (l) => l.hourlyPriceAtBooking) + sum(packages, (p) => p.hourlyPriceAtBooking),
      perDay:
        sum(loose, (l) => l.dailyPriceAtBooking) + sum(packages, (p) => p.dailyPriceAtBooking),
      depositTotal: roundTo5(sum(lines, (l) => l.depositAmountAtBooking)),
      deliveryTotal: fees.deliveryFee + fees.collectionFee,
      protectionPercent: settingValue(db, 'PROTECTION_FEE_PERCENT'),
      technician: {
        fee: sum(tools, (t) => t.technicianFee ?? 0),
        available: unsupported.length === 0,
        unsupportedTools: unsupported.map((t) => ({ toolId: t.id, name: t.name })),
      },
    },
  };
}

export function customerBookingViewBe(booking) {
  const items = db.filter('bookingItems', (bi) => bi.bookingId === booking.id);
  const delivery = db.find('bookingDeliveries', (d) => d.bookingId === booking.id);
  const assignment = db.find('technicianAssignments', (a) => a.bookingId === booking.id);
  const deadline =
    booking.status === 'CONFIRMED' && booking.confirmedAt
      ? Date.parse(booking.confirmedAt) + MOCK_ENV.customerCancelWindowMinutes * 60_000
      : null;
  return {
    id: booking.id,
    code: booking.code,
    status: booking.status,
    rentalType: booking.rentalType === 'HOUR' ? 'HOURLY' : 'DAILY',
    duration: booking.duration ?? 1,
    rentalTotal: booking.rentalTotal ?? items.reduce((a, i) => a + i.priceAtBooking, 0),
    startTime: booking.startTime ?? null,
    endTime: booking.endTime ?? null,
    confirmedAt: booking.confirmedAt ?? booking.createdAt,
    createdAt: booking.createdAt,
    _count: { bookingItems: items.length },
    deliveryMethod: booking.deliveryMethod,
    returnMethod: booking.returnMethod,
    cancelReason: booking.cancelReason ?? null,
    cancelledAt: booking.cancelledAt ?? null,
    delivery: delivery
      ? {
          addressText: delivery.addressText,
          latitude: delivery.latitude,
          longitude: delivery.longitude,
          deliveryFee: delivery.deliveryAmount,
          collectionFee: delivery.collectionAmount,
          driverName: delivery.driverName ?? null,
          driverPhone: delivery.driverPhone ?? null,
        }
      : null,
    bookingPackages: db
      .filter('bookingPackages', (bp) => bp.bookingId === booking.id)
      .map((bp) => ({
        packageId: bp.packageId,
        package: { id: bp.packageId, name: db.findById('packages', bp.packageId)?.name ?? '' },
      })),
    bookingItems: items.map((bi) => {
      const t = db.findById('tools', bi.toolId);
      return {
        id: bi.id,
        packageId: bi.packageId ?? null,
        priceAtBooking: bi.priceAtBooking,
        depositAmountAtBooking: bi.depositAmountAtBooking,
        protectionFeeAtBooking: bi.protectionFeeAtBooking ?? 0,
        lateFee: bi.lateFee ?? 0,
        damageLevel: bi.damageLevel ?? null,
        actualReturnTime: bi.actualReturnTime ?? null,
        handoverAt: bi.handoverAt ?? null,
        depositRefund: bi.depositRefund ?? null,
        tool: toolRef(t),
      };
    }),
    technicianAssignment: assignment ? { id: assignment.id, status: assignment.status } : null,
    selfCancelDeadline: deadline && deadline > now() ? iso(deadline) : null,
  };
}

const listRow = (b) => {
  const full = customerBookingViewBe(b);
  return {
    id: full.id,
    code: full.code,
    status: full.status,
    rentalType: full.rentalType,
    duration: full.duration,
    rentalTotal: full.rentalTotal,
    startTime: full.startTime,
    endTime: full.endTime,
    confirmedAt: full.confirmedAt,
    createdAt: full.createdAt,
    _count: full._count,
  };
};

// ── Confirm ─────────────────────────────────────────────────────────────────────────────
function confirmCart(user, cart, body) {
  return db.transaction(() => {
    // Re-check every line: a hidden tool or a lost unit changes the cart (409, 1.5).
    const removedTools = [];
    const kept = cart.items.filter((i) => {
      const t = db.findById('tools', i.toolId);
      const unit = db.findById('toolUnits', i.unitId);
      const stillFree = unit && unit.status === 'AVAILABLE' && !busyUnitIds(cart.id).has(unit.id);
      if (t?.isActive && stillFree) return true;
      const prev = removedTools.find((r) => r.toolId === i.toolId);
      if (prev) prev.unavailableCount += 1;
      else removedTools.push({ toolId: i.toolId, name: t?.name ?? '', unavailableCount: 1 });
      return false;
    });
    if (removedTools.length) {
      const brokenPackages = cart.packageIds.filter((pid) =>
        cart.items.some((i) => i.packageId === pid && !kept.includes(i)),
      );
      const updated = saveCart(cart, {
        items: kept.map((i) =>
          brokenPackages.includes(i.packageId) ? { ...i, packageId: null } : i,
        ),
        packageIds: cart.packageIds.filter((pid) => !brokenPackages.includes(pid)),
      });
      return {
        conflict: {
          statusCode: 409,
          error: 'Conflict',
          message: 'تغيّرت سلتك: بعض الأدوات لم تعد متاحة.',
          removedTools,
          splitPackages: brokenPackages.map((pid) => ({
            packageId: pid,
            name: db.findById('packages', pid)?.name ?? '',
          })),
          cart: cartView(updated),
        },
      };
    }

    const tools = cart.items.map((i) => db.findById('tools', i.toolId));
    if (body.withTechnician && tools.some((t) => !(t.technicianFee > 0))) {
      return {
        failure: error(400, 'VALIDATION_ERROR', 'لا يمكن طلب فنّي لبعض أدوات السلة.', {
          withTechnician: 'غير متاح لهذه الأدوات.',
        }),
      };
    }

    const daily = body.rentalType === 'DAILY';
    const rate = (o) => (daily ? o.dailyPrice : o.hourlyPrice);
    const pct = settingValue(db, 'PROTECTION_FEE_PERCENT');
    const id = db.nextId('bookings');
    const at = mockClock.iso();
    const lines = cart.items.map((i) => {
      const t = db.findById('tools', i.toolId);
      const pkg = i.packageId ? db.findById('packages', i.packageId) : null;
      const pkgTools = pkg ? cart.items.filter((x) => x.packageId === pkg.id).length : 1;
      const price = pkg
        ? Math.round((rate(pkg) * body.duration) / pkgTools)
        : rate(t) * body.duration;
      return { i, t, price };
    });
    const rentalTotal = lines.reduce((a, l) => a + l.price, 0);
    const booking = db.insert('bookings', {
      id,
      code: bookingCode(id),
      customerId: user.id,
      status: 'CONFIRMED',
      rentalType: daily ? 'DAY' : 'HOUR',
      duration: body.duration,
      rentalTotal,
      startTime: null,
      endTime: null,
      deliveryMethod: cart.deliveryMethod,
      returnMethod: cart.returnMethod,
      cancelledAt: null,
      cancelReason: null,
      cancelledByUserId: null,
      confirmedAt: at,
      createdAt: at,
    });
    lines.forEach(({ i, t, price }) =>
      db.insert('bookingItems', {
        bookingId: id,
        toolId: t.id,
        toolUnitId: i.unitId,
        packageId: i.packageId ?? null,
        hourlyPriceAtBooking: t.hourlyPrice,
        dailyPriceAtBooking: t.dailyPrice,
        priceAtBooking: price,
        depositAmountAtBooking: t.depositAmount,
        protectionFeeAtBooking: body.withProtection ? roundTo5((price * pct) / 100) : 0,
        damageLevel: null,
        actualReturnTime: null,
      }),
    );
    cart.packageIds.forEach((pid) => {
      const p = db.findById('packages', pid);
      db.insert('bookingPackages', {
        bookingId: id,
        packageId: pid,
        packagePriceAtBooking: rate(p) * body.duration,
      });
    });
    if (cart.delivery) {
      const fees = deliveryFees(cart);
      db.insert('bookingDeliveries', {
        bookingId: id,
        addressText: cart.delivery.addressText,
        latitude: cart.delivery.lat,
        longitude: cart.delivery.lng,
        deliveryAmount: fees.deliveryFee,
        collectionAmount: fees.collectionFee,
        driverName: null,
        driverPhone: null,
      });
    }
    if (body.withTechnician) {
      db.insert('technicianAssignments', {
        bookingId: id,
        technicianId: null,
        technicianFee: tools.reduce((a, t) => a + t.technicianFee, 0),
        commissionRateAtBooking: settingValue(db, 'TECHNICIAN_COMMISSION_PERCENT'),
        status: 'OPEN',
        acceptedAt: null,
        completedAt: null,
        createdAt: at,
      });
    }
    db.remove('carts', (c) => c.id === cart.id);
    return { booking };
  });
}

export const cartHandlers = [
  http.get(
    `${API}/bookings/cart`,
    withMockBehaviour(({ request }) => {
      const auth = customer(request);
      if (auth.response) return auth.response;
      const cart = liveCart(auth.user.id);
      return ok(cart ? cartView(cart) : null);
    }),
  ),

  http.post(
    `${API}/bookings/cart/items`,
    withMockBehaviour(async ({ request }) => {
      const auth = customer(request);
      if (auth.response) return auth.response;
      if (auth.user.isBanned) return error(403, 'USER_BANNED', 'تم إيقاف هذا الحساب.');
      const body = await readJson(request);
      let cart = liveCart(auth.user.id) ?? newCart(auth.user.id);
      let notice = null;

      if (body.packageId !== undefined) {
        const pkg = db.findById('packages', Number(body.packageId));
        if (!pkg || pkg.isActive === false) return error(404, 'NOT_FOUND', 'لم نجد هذه الباقة.');
        if (cart.packageIds.includes(pkg.id)) return ok({ notice: null, cart: cartView(cart) });
        const toolIds = db
          .filter('packageTools', (pt) => pt.packageId === pkg.id)
          .map((pt) => pt.toolId);
        const items = [...cart.items];
        let nextItemId = cart.nextItemId;
        const taken = { ...cart, items };
        const units = toolIds.map((tid) => {
          const u = freeUnit(tid, taken, { companyOnly: true });
          if (u) items.push({ id: nextItemId, toolId: tid, unitId: u.id, packageId: pkg.id });
          if (u) nextItemId += 1;
          return u;
        });
        if (units.every(Boolean)) {
          cart = saveCart(cart, { items, nextItemId, packageIds: [...cart.packageIds, pkg.id] });
        } else {
          // Incomplete: the available tools are added at their normal prices (C14).
          cart = saveCart(cart, {
            items: items.map((i) => (i.packageId === pkg.id ? { ...i, packageId: null } : i)),
            nextItemId,
          });
          notice =
            'باقة ' + pkg.name + ' غير مكتملة الآن، فأضفنا أدواتها المتاحة بأسعارها العادية.';
        }
        return ok({ notice, cart: cartView(cart) }, 201);
      }

      const tool = db.findById('tools', Number(body.toolId));
      if (!tool || !tool.isActive) return error(404, 'NOT_FOUND', 'لم نجد هذه الأداة.');
      const quantity = Number.isInteger(body.quantity) && body.quantity > 0 ? body.quantity : 1;
      const items = [...cart.items];
      let nextItemId = cart.nextItemId;
      for (let n = 0; n < quantity; n += 1) {
        const u = freeUnit(tool.id, { ...cart, items });
        if (!u) {
          return error(409, 'PIECE_UNAVAILABLE', 'لا قطعة متاحة الآن من «' + tool.name + '».');
        }
        items.push({ id: nextItemId, toolId: tool.id, unitId: u.id, packageId: null });
        nextItemId += 1;
      }
      cart = saveCart(cart, { items, nextItemId });
      return ok({ notice: null, cart: cartView(cart) }, 201);
    }),
  ),

  http.delete(
    `${API}/bookings/cart/items/:id`,
    withMockBehaviour(({ request, params }) => {
      const auth = customer(request);
      if (auth.response) return auth.response;
      const cart = liveCart(auth.user.id);
      if (!cart || !cart.items.some((i) => String(i.id) === params.id)) {
        return error(404, 'NOT_FOUND', 'العنصر غير موجود في السلة.');
      }
      const items = cart.items.filter((i) => String(i.id) !== params.id);
      // Like the live server, answer with the remaining cart in its raw shape.
      if (!items.length) {
        db.remove('carts', (c) => c.id === cart.id);
        return ok(null);
      }
      return ok(cartView(saveCart(cart, { items })));
    }),
  ),

  http.delete(
    `${API}/bookings/cart/packages/:id`,
    withMockBehaviour(({ request, params }) => {
      const auth = customer(request);
      if (auth.response) return auth.response;
      const cart = liveCart(auth.user.id);
      const pid = Number(params.id);
      if (!cart || !cart.packageIds.includes(pid)) {
        return error(404, 'NOT_FOUND', 'الباقة غير موجودة في السلة.');
      }
      const items = cart.items.filter((i) => i.packageId !== pid);
      if (!items.length) {
        db.remove('carts', (c) => c.id === cart.id);
        return ok(null);
      }
      const packageIds = cart.packageIds.filter((x) => x !== pid);
      return ok(cartView(saveCart(cart, { items, packageIds })));
    }),
  ),

  http.put(
    `${API}/bookings/cart/delivery`,
    withMockBehaviour(async ({ request }) => {
      const auth = customer(request);
      if (auth.response) return auth.response;
      const cart = liveCart(auth.user.id);
      if (!cart) return error(404, 'NOT_FOUND', 'لا سلة لديك.');
      const b = await readJson(request);
      if (
        !['PICKUP', 'DELIVERY'].includes(b.deliveryMethod) ||
        !['SELF', 'COLLECTION'].includes(b.returnMethod)
      ) {
        return error(400, 'VALIDATION_ERROR', 'طريقة تسليم أو إرجاع غير صالحة.');
      }
      const needs = b.deliveryMethod === 'DELIVERY' || b.returnMethod === 'COLLECTION';
      if (
        needs &&
        (!String(b.addressText ?? '').trim() ||
          typeof b.latitude !== 'number' ||
          typeof b.longitude !== 'number')
      ) {
        return error(400, 'LOCATION_REQUIRED', 'حدّد موقع التوصيل والاستلام.', {
          location: 'حدّد موقعك على الخريطة.',
        });
      }
      const updated = saveCart(cart, {
        deliveryMethod: b.deliveryMethod,
        returnMethod: b.returnMethod,
        delivery: needs
          ? { addressText: b.addressText.trim(), lat: b.latitude, lng: b.longitude }
          : null,
      });
      return ok(cartView(updated));
    }),
  ),

  http.post(
    `${API}/bookings/confirm`,
    withMockBehaviour(async ({ request }) => {
      const auth = customer(request);
      if (auth.response) return auth.response;
      if (auth.user.isBanned) return error(403, 'USER_BANNED', 'تم إيقاف هذا الحساب.');
      const body = await readJson(request);
      const messages = [];
      if (!['HOURLY', 'DAILY'].includes(body.rentalType))
        messages.push('نوع الإيجار يجب أن يكون HOURLY أو DAILY');
      if (!Number.isInteger(body.duration) || body.duration < 1)
        messages.push('مدة الإيجار يجب أن تكون 1 على الأقل');
      if (messages.length)
        return json({ message: messages, error: 'Bad Request', statusCode: 400 }, { status: 400 });
      const cart = liveCart(auth.user.id);
      if (!cart || !cart.items.length) {
        return error(410, 'CART_ITEM_EXPIRED', 'انتهى الحجز المؤقت لسلتك. أضف الأدوات من جديد.');
      }
      const result = confirmCart(auth.user, cart, body);
      if (result.conflict) return json(result.conflict, { status: 409 });
      if (result.failure) return result.failure;
      return ok(customerBookingViewBe(result.booking), 201);
    }),
  ),

  http.get(
    `${API}/bookings/my`,
    withMockBehaviour(({ request }) => {
      const auth = customer(request);
      if (auth.response) return auth.response;
      const url = new URL(request.url);
      const status = url.searchParams.get('status');
      const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
      const limit = Math.max(1, Number(url.searchParams.get('limit')) || 10);
      const rows = db
        .filter('bookings', (b) => b.customerId === auth.user.id)
        .filter((b) => !status || b.status === status)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      return ok({
        items: rows.slice((page - 1) * limit, page * limit).map(listRow),
        total: rows.length,
        totalPages: Math.ceil(rows.length / limit),
      });
    }),
  ),

  http.get(
    `${API}/bookings/:id`,
    withMockBehaviour(({ request, params }) => {
      const auth = customer(request);
      if (auth.response) return auth.response;
      const booking = db.findById('bookings', params.id);
      if (!booking || booking.customerId !== auth.user.id) {
        return error(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
      }
      return ok(customerBookingViewBe(booking));
    }),
  ),

  http.patch(
    `${API}/bookings/:id/cancel`,
    withMockBehaviour(({ request, params }) => {
      const auth = customer(request);
      if (auth.response) return auth.response;
      const booking = db.findById('bookings', params.id);
      if (!booking || booking.customerId !== auth.user.id) {
        return error(404, 'NOT_FOUND', 'لم نجد هذا الحجز.');
      }
      if (booking.status !== 'CONFIRMED') {
        return error(400, 'INVALID_STATE', 'لا يمكن إلغاء هذا الحجز في حالته الحالية.');
      }
      if (!customerBookingViewBe(booking).selfCancelDeadline) {
        return error(400, 'CANCEL_WINDOW_EXPIRED', 'انتهت مهلة الإلغاء. تواصل مع الإدارة.');
      }
      const updated = db.transaction(() => {
        const u = db.update('bookings', booking.id, {
          status: 'CANCELLED',
          cancelReason: 'CUSTOMER_REQUEST',
          cancelledAt: mockClock.iso(),
          cancelledByUserId: auth.user.id,
        });
        // The technician request goes with it (FRONTEND_BREAKING_CHANGES 3.4, C42).
        db.updateWhere(
          'technicianAssignments',
          (a) => a.bookingId === booking.id && (a.status === 'OPEN' || a.status === 'ACCEPTED'),
          { status: 'CANCELLED' },
        );
        return u;
      });
      return ok(customerBookingViewBe(updated));
    }),
  ),
];
