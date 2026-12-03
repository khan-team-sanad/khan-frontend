import { MOCK_ENV } from '../mockEnv';
import { roundTo5 } from './money';

/**
 * Booking rules of the backend, simulated in the mock server only (R3).
 * requirements §2.1, §2.2, §2.3, §2.7, §4; C9, C11, C14, C15, C24, C32–C34, C39, C46–C52.
 */

export const HOUR_MS = 3_600_000;
const LOCKING = new Set(['CONFIRMED', 'ACTIVE']);
const BOOKABLE_UNIT = new Set(['AVAILABLE', 'RENTED']);

export function settingValue(db, key) {
  return db.find('settings', (s) => s.key === key)?.value ?? null;
}

/** End of a booking: the server computes it (CLAUDE.md §6.2). */
export function endTimeMs(startMs, rentalType, duration) {
  return startMs + duration * (rentalType === 'DAY' ? 24 : 1) * HOUR_MS;
}

/** C34: newStart < existingEnd + buffer AND newEnd + buffer > existingStart. */
export function overlapsWithBuffer(start, end, otherStart, otherEnd) {
  const buffer = MOCK_ENV.bufferHours * HOUR_MS;
  return start < otherEnd + buffer && end + buffer > otherStart;
}

/** Intervals during which a unit is locked by CONFIRMED/ACTIVE bookings (C9). */
function lockedIntervals(db, unitId, excludeBookingId) {
  return db
    .filter('bookingItems', (bi) => bi.toolUnitId === unitId && bi.bookingId !== excludeBookingId)
    .map((bi) => db.findById('bookings', bi.bookingId))
    .filter((b) => b && LOCKING.has(b.status))
    .map((b) => [Date.parse(b.startTime), Date.parse(b.endTime)]);
}

/**
 * A free unit of the tool for the period (OQ-01: availability per model; a unit in
 * MAINTENANCE or LOST takes no new bookings, C38). `taken` holds units already allocated
 * in this same request, so a tool in the cart twice needs two units.
 */
export function findFreeUnit(db, toolId, start, end, taken, excludeBookingId) {
  return (
    db
      .filter('toolUnits', (u) => u.toolId === toolId && BOOKABLE_UNIT.has(u.status))
      .find(
        (u) =>
          !taken.has(u.id) &&
          lockedIntervals(db, u.id, excludeBookingId).every(
            ([s, e]) => !overlapsWithBuffer(start, end, s, e),
          ),
      ) ?? null
  );
}

/**
 * Earliest time a one-hour rental could start on this unit (OQ-37), or null when unknown
 * (the unit is out on an overdue booking: its return time is not known).
 */
function unitFreeFrom(db, unit, nowMs) {
  const intervals = lockedIntervals(db, unit.id);
  const buffer = MOCK_ENV.bufferHours * HOUR_MS;
  let floor = nowMs;
  if (unit.status === 'RENTED') {
    const active = db
      .filter('bookingItems', (bi) => bi.toolUnitId === unit.id)
      .map((bi) => db.findById('bookings', bi.bookingId))
      .find((b) => b?.status === 'ACTIVE');
    if (active) {
      const end = Date.parse(active.endTime);
      if (end <= nowMs) return null;
      floor = end + buffer;
    }
  }
  const candidates = [floor, ...intervals.map(([, e]) => e + buffer)]
    .filter((t) => t >= floor)
    .sort((a, b) => a - b);
  return (
    candidates.find((t) =>
      intervals.every(([s, e]) => !overlapsWithBuffer(t, t + HOUR_MS, s, e)),
    ) ?? null
  );
}

/**
 * A tool's status now, as the backend would send it on catalog cards (OQ-37):
 * AVAILABLE if a unit is free for a rental starting now, UNAVAILABLE if no unit can be
 * booked at all (MAINTENANCE or LOST, C38), else RENTED with the earliest free time.
 */
export function toolAvailabilityNow(db, toolId, nowMs) {
  const units = db.filter('toolUnits', (u) => u.toolId === toolId && BOOKABLE_UNIT.has(u.status));
  if (!units.length) return { status: 'UNAVAILABLE', availableAt: null };
  const freeTimes = units.map((u) => unitFreeFrom(db, u, nowMs));
  if (freeTimes.includes(nowMs)) return { status: 'AVAILABLE', availableAt: null };
  const known = freeTimes.filter((t) => t !== null);
  return {
    status: 'RENTED',
    availableAt: known.length ? new Date(Math.min(...known)).toISOString() : null,
  };
}

/** Straight-line distance in km (C46: Haversine, no map service). */
export function haversineKm(a, b) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** C47: max(minimumDeliveryFee, km × pricePerKm), per requested service. */
export function deliveryQuote(db, input) {
  const needsDelivery = input.deliveryMethod === 'DELIVERY';
  const needsCollection = input.returnMethod === 'COLLECTION';
  if (!needsDelivery && !needsCollection) return null;
  const km = Math.round(haversineKm(MOCK_ENV.hq, input.location) * 10) / 10;
  const fee = Math.max(
    settingValue(db, 'MINIMUM_DELIVERY_FEE'),
    km * settingValue(db, 'PRICE_PER_KM'),
  );
  return {
    distanceKm: km,
    deliveryAmount: needsDelivery ? fee : 0,
    collectionAmount: needsCollection ? fee : 0,
  };
}

const rate = (thing, rentalType) => (rentalType === 'DAY' ? thing.dailyPrice : thing.hourlyPrice);

/**
 * Validates the parts of a CheckoutInput that do not depend on availability.
 * @returns {{ status: number, code: string, message: string, fields?: object } | null}
 */
export function validateCheckout(db, input, nowMs) {
  const fields = {};
  if (!Array.isArray(input.items) || input.items.length === 0) fields.items = 'السلة فارغة.';
  if (!['HOUR', 'DAY'].includes(input.rentalType)) fields.rentalType = 'اختر نوع الإيجار.';
  if (!['PICKUP', 'DELIVERY'].includes(input.deliveryMethod))
    fields.deliveryMethod = 'اختر طريقة التسليم.';
  if (!['SELF', 'COLLECTION'].includes(input.returnMethod))
    fields.returnMethod = 'اختر طريقة الإرجاع.';
  if (Object.keys(fields).length) {
    return { status: 422, code: 'VALIDATION_ERROR', message: 'بعض البيانات غير صالحة.', fields };
  }

  const start = Date.parse(input.startTime ?? '');
  const duration = input.duration;
  const max = MOCK_ENV.maxDuration[input.rentalType];
  if (Number.isNaN(start) || !Number.isInteger(duration) || duration < 1) {
    return { status: 422, code: 'INVALID_SCHEDULE', message: 'الموعد أو المدة غير صالحة.' };
  }
  if (start < nowMs + MOCK_ENV.minLeadMinutes * 60_000) {
    return {
      status: 422,
      code: 'INVALID_SCHEDULE',
      message: `اختر موعداً بعد ${MOCK_ENV.minLeadMinutes} دقيقة من الآن على الأقل.`,
      fields: { startTime: 'الموعد قريب جداً أو في الماضي.' },
    };
  }
  if (start > nowMs + MOCK_ENV.maxAdvanceDays * 24 * HOUR_MS) {
    return {
      status: 422,
      code: 'INVALID_SCHEDULE',
      message: `يمكن الحجز حتى ${MOCK_ENV.maxAdvanceDays} يوماً مقدماً.`,
      fields: { startTime: 'الموعد بعيد جداً.' },
    };
  }
  if (duration > max) {
    return {
      status: 422,
      code: 'INVALID_SCHEDULE',
      message: `أقصى مدة ${max} ${input.rentalType === 'DAY' ? 'يوماً' : 'ساعة'}.`,
      fields: { duration: 'المدة أطول من المسموح.' },
    };
  }

  const needsLocation = input.deliveryMethod === 'DELIVERY' || input.returnMethod === 'COLLECTION';
  const loc = input.location;
  if (
    needsLocation &&
    !(
      loc &&
      Number.isFinite(loc.lat) &&
      Number.isFinite(loc.lng) &&
      String(loc.addressText ?? '').trim()
    )
  ) {
    return {
      status: 422,
      code: 'LOCATION_REQUIRED',
      message: 'حدّد موقعك على الخريطة واكتب وصف العنوان.',
      fields: { location: 'الموقع مطلوب للتوصيل أو الاستلام.' },
    };
  }

  for (const item of input.items) {
    const known =
      item?.kind === 'TOOL'
        ? db.find('tools', (t) => String(t.id) === String(item.id) && t.isActive)
        : item?.kind === 'PACKAGE'
          ? db.findById('packages', item.id)
          : null;
    if (!known) {
      return {
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'في السلة عنصر لم يعد معروضاً. احذفه وأعد المحاولة.',
        fields: { items: 'عنصر غير معروف.' },
      };
    }
  }
  return null;
}

/**
 * Builds the quote and the unit allocation for a valid CheckoutInput (C11, C14, C15, C24).
 * Unavailable lines are returned with available: false and stay out of the totals.
 *
 * @returns {{ quote: object, lines: object[], packages: object[], delivery: object|null, technicianFee: number|null, startMs: number, endMs: number }}
 */
export function buildQuote(db, input, { excludeBookingId } = {}) {
  const startMs = Date.parse(input.startTime);
  const endMs = endTimeMs(startMs, input.rentalType, input.duration);
  const taken = new Set();
  const lines = [];
  const packages = [];
  const protect = Boolean(input.protectionSelected);

  const toolLine = (tool, extra) => {
    const unit = findFreeUnit(db, tool.id, startMs, endMs, taken, excludeBookingId);
    if (unit) taken.add(unit.id);
    return {
      kind: 'TOOL',
      refId: tool.id,
      name: tool.name,
      available: Boolean(unit),
      rent: rate(tool, input.rentalType) * input.duration,
      deposit: tool.depositAmount,
      protectionFee: protect ? tool.protectionFee : 0,
      unitId: unit?.id ?? null,
      tool,
      ...extra,
    };
  };

  for (const item of input.items) {
    if (item.kind === 'TOOL') {
      lines.push(toolLine(db.findById('tools', item.id)));
      continue;
    }
    const pkg = db.findById('packages', item.id);
    const tools = db
      .filter('packageTools', (pt) => pt.packageId === pkg.id)
      .map((pt) => db.findById('tools', pt.toolId));
    const snapshot = new Set(taken);
    const trial = tools.map((tool) => toolLine(tool, { fromPackageId: pkg.id }));
    const split = trial.some((l) => !l.available);
    if (!split) {
      lines.push(...trial.map((l) => ({ ...l, rent: 0 })));
      packages.push({
        id: pkg.id,
        name: pkg.name,
        price: rate(pkg, input.rentalType) * input.duration,
        split: false,
      });
    } else {
      // C14: the package is dissolved; available tools at their regular prices.
      taken.clear();
      snapshot.forEach((u) => taken.add(u));
      trial.forEach((l) => l.unitId && taken.add(l.unitId));
      lines.push(...trial.map((l) => ({ ...l, splitFromPackage: true })));
      packages.push({ id: pkg.id, name: pkg.name, price: 0, split: true });
    }
  }

  const usable = lines.filter((l) => l.available);
  const sum = (arr, pick) => arr.reduce((acc, x) => acc + pick(x), 0);
  const delivery = deliveryQuote(db, input);
  const technicianFee = input.technicianRequested
    ? sum(usable, (l) => l.tool.technicianFee ?? 0) // OQ-10
    : null;

  const totals = {
    rent: sum(usable, (l) => l.rent) + sum(packages, (p) => p.price),
    deposits: sum(usable, (l) => l.deposit),
    protection: sum(usable, (l) => l.protectionFee),
    delivery: delivery ? delivery.deliveryAmount + delivery.collectionAmount : 0,
    technician: technicianFee ?? 0,
  };
  totals.grandTotal =
    totals.rent + totals.deposits + totals.protection + totals.delivery + totals.technician;

  const quote = {
    startTime: new Date(startMs).toISOString(),
    endTime: new Date(endMs).toISOString(),
    items: lines.map((l) => ({
      kind: l.kind,
      refId: l.refId,
      name: l.name,
      available: l.available,
      ...(l.fromPackageId ? { fromPackageId: l.fromPackageId } : {}),
      ...(l.splitFromPackage ? { splitFromPackage: true } : {}),
      rent: l.rent,
      deposit: l.deposit,
      protectionFee: l.protectionFee,
    })),
    packages,
    delivery,
    technicianFee,
    totals,
    payableAtHandover: roundTo5(totals.grandTotal),
  };
  return { quote, lines, packages, delivery, technicianFee, startMs, endMs };
}

/** C31, C35: 0 within grace, else ceil(late hours) × dailyPrice / 24. */
export function lateFeeFor(endMs, actualReturnMs, dailyPrice) {
  const lateMs = actualReturnMs - endMs;
  if (lateMs <= MOCK_ENV.returnGraceMinutes * 60_000) return 0;
  return Math.ceil(lateMs / HOUR_MS) * (dailyPrice / 24);
}

/** C13, C23: refund 0 for MAJOR, or MINOR without protection; else the whole deposit. */
export function depositRefundFor(damageLevel, protectionFee, deposit) {
  if (damageLevel === 'MAJOR' || (damageLevel === 'MINOR' && !protectionFee)) return 0;
  return deposit;
}

/** C17: an OPEN request past the booking start is UNFULFILLED (computed, never stored). */
export function technicianRequestStatus(assignment, booking, nowMs) {
  if (assignment.status === 'OPEN' && nowMs >= Date.parse(booking.startTime)) return 'UNFULFILLED';
  return assignment.status;
}

/** Totals of a stored booking, from its snapshots (§4: never stored as a field). */
export function bookingTotals(db, booking) {
  const items = db.filter('bookingItems', (bi) => bi.bookingId === booking.id);
  const pkgs = db.filter('bookingPackages', (bp) => bp.bookingId === booking.id);
  const delivery = db.find('bookingDeliveries', (d) => d.bookingId === booking.id);
  const tech = db.find('technicianAssignments', (t) => t.bookingId === booking.id);
  const sum = (arr, pick) => arr.reduce((acc, x) => acc + pick(x), 0);
  const totals = {
    rent: sum(items, (i) => i.priceAtBooking) + sum(pkgs, (p) => p.packagePriceAtBooking),
    deposits: sum(items, (i) => i.depositAmountAtBooking),
    protection: sum(items, (i) => i.protectionFeeAtBooking),
    delivery: delivery ? delivery.deliveryAmount + delivery.collectionAmount : 0,
    technician: tech ? tech.technicianFee : 0,
  };
  totals.grandTotal =
    totals.rent + totals.deposits + totals.protection + totals.delivery + totals.technician;
  return { totals, payableAtHandover: roundTo5(totals.grandTotal) };
}

/** Booking code: unique and readable (KH-1001…). */
export function bookingCode(id) {
  return `KH-${1000 + Number(id)}`;
}
