import { MOCK_PASSWORD } from '../mockEnv';
import { placeholderImage } from './images';

/**
 * Seed data (§7.12). Tables and field names follow docs/erd.md.
 * TEST NUMBERS ONLY: these are not the company's prices.
 *
 * @param {number} nowMs mock clock at seed time
 */
export function createSeed(nowMs) {
  const HOUR = 3_600_000;
  const DAY = 24 * HOUR;
  const iso = (ms) => new Date(ms).toISOString();
  const created = iso(nowMs - 30 * DAY);
  // Next day at 10:00 Damascus (UTC+3) ≈ 07:00Z, used to make readable schedules.
  const startOfTomorrowUtc = new Date(nowMs + DAY);
  startOfTomorrowUtc.setUTCHours(7, 0, 0, 0);
  const tomorrow10 = startOfTomorrowUtc.getTime();

  const users = [
    { id: 1, fullName: 'مدير النظام', phone: '0900000000', role: 'ADMIN', isBanned: false },
    { id: 2, fullName: 'سامر', phone: '0911111111', role: 'CUSTOMER', isBanned: false },
    { id: 3, fullName: 'هادي', phone: '0922222222', role: 'CUSTOMER', isBanned: false },
    { id: 4, fullName: 'ليلى', phone: '0933333333', role: 'OWNER', isBanned: false },
    { id: 5, fullName: 'خالد', phone: '0944444444', role: 'TECHNICIAN', isBanned: false },
    { id: 6, fullName: 'مازن', phone: '0955555555', role: 'TECHNICIAN', isBanned: false },
    { id: 7, fullName: 'وسيم', phone: '0966666666', role: 'CUSTOMER', isBanned: true },
    // رنا: the customer of the operations scenario below (admin dashboard, P6-P8).
    { id: 8, fullName: 'رنا', phone: '0977777777', role: 'CUSTOMER', isBanned: false },
  ].map((u) => ({ ...u, passwordHash: `mock$${MOCK_PASSWORD}`, createdAt: created }));

  const categories = [
    {
      id: 1,
      name: 'أدوات كهربائية',
      description: 'مثاقب ومناشير ومفكات كهربائية',
      updatedAt: created,
    },
    { id: 2, name: 'سلالم', description: 'سلالم منزلية ومهنية', updatedAt: created },
    { id: 3, name: 'تنظيف', description: 'غسالات ضغط ومكانس', updatedAt: created },
  ];

  const tool = (t) => ({
    description: '',
    // Real safety videos are supplied by the company; null exercises the "no video" state (OQ-20).
    safetyVideoUrl: null,
    createdAt: created,
    updatedAt: created,
    isActive: true,
    technicianFee: 1000,
    ...t,
  });

  const tools = [
    tool({
      id: 1,
      name: 'مثقب',
      description: 'مثقب كهربائي للخرسانة والخشب والمعدن.',
      categoryId: 1,
      hourlyPrice: 15,
      dailyPrice: 240,
      depositAmount: 1000,
      protectionFee: 50,
      technicianFee: 1500,
      // Public CC0 sample clip standing in for the company's safety video.
      safetyVideoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    }),
    tool({
      id: 2,
      name: 'منشار دائري',
      description: 'منشار دائري للخشب. أداة مودعة لدى الشركة من مالكها.',
      categoryId: 1,
      hourlyPrice: 20,
      dailyPrice: 300,
      depositAmount: 1500,
      protectionFee: 75,
      technicianFee: 2000,
    }),
    tool({
      id: 3,
      name: 'سلم',
      description: 'سلم ألمنيوم بطول 3 أمتار.',
      categoryId: 2,
      hourlyPrice: 10,
      dailyPrice: 150,
      depositAmount: 500,
      protectionFee: 25,
      technicianFee: 0,
    }),
    tool({
      id: 4,
      name: 'غسالة ضغط',
      description: 'غسالة ضغط عالٍ للأرضيات والسيارات.',
      categoryId: 3,
      hourlyPrice: 25,
      dailyPrice: 400,
      depositAmount: 2000,
      protectionFee: 100,
    }),
    tool({
      id: 5,
      name: 'مفك كهربائي',
      description: 'مفك كهربائي بشحن، مع مجموعة رؤوس.',
      categoryId: 1,
      hourlyPrice: 10,
      dailyPrice: 160,
      depositAmount: 600,
      protectionFee: 30,
    }),
    tool({
      id: 6,
      name: 'مكنسة صناعية',
      description: 'غير مفعّلة: لا تظهر في الكتالوج.',
      categoryId: 3,
      hourlyPrice: 20,
      dailyPrice: 320,
      depositAmount: 1200,
      protectionFee: 60,
      isActive: false,
    }),
    tool({
      id: 7,
      name: 'جلاخة زاوية',
      description: 'جلاخة زاوية لقص المعادن والبلاط وتنعيمها، قرص 115 مم.',
      categoryId: 1,
      hourlyPrice: 15,
      dailyPrice: 200,
      depositAmount: 800,
      protectionFee: 40,
    }),
    tool({
      id: 8,
      name: 'سلم مزدوج',
      description: 'سلم مزدوج قابل للطي بخمس درجات، مناسب للأعمال المنزلية.',
      categoryId: 2,
      hourlyPrice: 10,
      dailyPrice: 120,
      depositAmount: 400,
      protectionFee: 20,
      technicianFee: 0,
    }),
    tool({
      id: 9,
      name: 'مكنسة رطب وجاف',
      description: 'مكنسة كهربائية للغبار والماء، خزان 30 لتراً.',
      categoryId: 3,
      hourlyPrice: 15,
      dailyPrice: 220,
      depositAmount: 900,
      protectionFee: 45,
    }),
    tool({
      id: 10,
      name: 'آلة تلميع أرضيات',
      description: 'آلة تلميع وتنظيف للأرضيات الرخامية والسيراميك.',
      categoryId: 3,
      hourlyPrice: 30,
      dailyPrice: 450,
      depositAmount: 2500,
      protectionFee: 120,
    }),
  ];

  /** Illustration per tool for the placeholder images (mock-only, not an ERD field). */
  const IMAGE_KIND = {
    1: 'drill',
    2: 'saw',
    3: 'ladder',
    4: 'washer',
    5: 'screwdriver',
    6: 'vacuum',
    7: 'grinder',
    8: 'ladder',
    9: 'vacuum',
    10: 'polisher',
  };

  // Three images per tool; the primary is deliberately not the first row for tool 1,
  // so "primary first" (P3.4) is exercised.
  const toolImages = tools.flatMap((t, i) => {
    const kind = IMAGE_KIND[t.id];
    const base = i * 3;
    const firstIsPrimary = t.id !== 1;
    return [
      {
        id: base + 1,
        toolId: t.id,
        imageUrl: placeholderImage(kind, 1),
        isPrimary: firstIsPrimary,
      },
      {
        id: base + 2,
        toolId: t.id,
        imageUrl: placeholderImage(kind, 0),
        isPrimary: !firstIsPrimary,
      },
      { id: base + 3, toolId: t.id, imageUrl: placeholderImage(kind, 2), isPrimary: false },
    ];
  });

  const unit = (u) => ({ ownerId: null, ownerCommissionRate: null, createdAt: created, ...u });
  const toolUnits = [
    unit({ id: 1, toolId: 1, code: 'DRL-01', status: 'AVAILABLE' }),
    unit({ id: 2, toolId: 1, code: 'DRL-02', status: 'AVAILABLE' }),
    unit({
      id: 3,
      toolId: 2,
      code: 'SAW-01',
      status: 'AVAILABLE',
      ownerId: 4,
      ownerCommissionRate: 40,
    }),
    unit({ id: 4, toolId: 3, code: 'LAD-01', status: 'MAINTENANCE' }),
    unit({ id: 5, toolId: 4, code: 'PWS-01', status: 'LOST' }),
    unit({ id: 6, toolId: 5, code: 'SCR-01', status: 'AVAILABLE' }),
    unit({ id: 7, toolId: 6, code: 'VAC-01', status: 'AVAILABLE' }),
    unit({ id: 8, toolId: 7, code: 'GRD-01', status: 'AVAILABLE' }),
    unit({ id: 9, toolId: 8, code: 'LAD-02', status: 'AVAILABLE' }),
    unit({ id: 10, toolId: 9, code: 'VAC-02', status: 'AVAILABLE' }),
    unit({ id: 11, toolId: 10, code: 'PLS-01', status: 'AVAILABLE' }),
  ];

  const packages = [
    {
      id: 1,
      name: 'تركيب رفوف',
      description: 'مثقب ومفك كهربائي: كل ما تحتاجه لتركيب الرفوف.',
      imageUrl: placeholderImage('kit', 1),
      hourlyPrice: 20,
      dailyPrice: 350,
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 2,
      name: 'تنظيف شامل',
      description: 'مكنسة رطب وجاف وآلة تلميع: لتنظيف البيت أو المحل بعد الورشة.',
      imageUrl: placeholderImage('polisher', 0),
      hourlyPrice: 40,
      dailyPrice: 600,
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 3,
      name: 'ورشة معادن صغيرة',
      description: 'مثقب وجلاخة زاوية لأعمال الحديد الخفيفة.',
      imageUrl: null,
      hourlyPrice: 25,
      dailyPrice: 390,
      createdAt: created,
      updatedAt: created,
    },
  ];
  // C12: packages contain company tools only (the owner's saw, tool 2, is never in one).
  const packageTools = [
    { packageId: 1, toolId: 1 },
    { packageId: 1, toolId: 5 },
    { packageId: 2, toolId: 9 },
    { packageId: 2, toolId: 10 },
    { packageId: 3, toolId: 1 },
    { packageId: 3, toolId: 7 },
  ];

  const settings = [
    // The backend's keys (khan-api collection, «Settings»).
    { key: 'PROTECTION_FEE_PERCENT', value: 10, updatedAt: created, updatedByAdminId: 1 },
    { key: 'TECHNICIAN_COMMISSION_PERCENT', value: 60, updatedAt: created, updatedByAdminId: 1 },
    { key: 'PRICE_PER_KM', value: 500, updatedAt: created, updatedByAdminId: 1 },
    { key: 'MINIMUM_DELIVERY_FEE', value: 3000, updatedAt: created, updatedByAdminId: 1 },
  ];

  const booking = (b) => ({
    cancelledAt: null,
    cancelReason: null,
    cancelledByUserId: null,
    deliveryMethod: 'PICKUP',
    returnMethod: 'SELF',
    ...b,
  });

  // B1: future booking on the ladder unit that is now in MAINTENANCE (C38 test case).
  // B2, B3: Hadi's two past no-shows (no-show counter = 2).
  const bookings = [
    booking({
      id: 1,
      code: 'KH-1001',
      customerId: 2,
      status: 'CONFIRMED',
      rentalType: 'DAY',
      startTime: iso(tomorrow10 + 2 * DAY),
      endTime: iso(tomorrow10 + 3 * DAY),
      createdAt: iso(nowMs - 2 * DAY),
    }),
    booking({
      id: 2,
      code: 'KH-0991',
      customerId: 3,
      status: 'NO_SHOW',
      rentalType: 'HOUR',
      startTime: iso(nowMs - 20 * DAY),
      endTime: iso(nowMs - 20 * DAY + 3 * HOUR),
      cancelledAt: iso(nowMs - 20 * DAY + 2 * HOUR),
      cancelReason: 'NO_SHOW',
      cancelledByUserId: 1,
      createdAt: iso(nowMs - 21 * DAY),
    }),
    booking({
      id: 3,
      code: 'KH-0995',
      customerId: 3,
      status: 'NO_SHOW',
      rentalType: 'DAY',
      startTime: iso(nowMs - 10 * DAY),
      endTime: iso(nowMs - 9 * DAY),
      cancelledAt: iso(nowMs - 10 * DAY + 3 * HOUR),
      cancelReason: 'NO_SHOW',
      cancelledByUserId: 1,
      createdAt: iso(nowMs - 11 * DAY),
    }),
  ];

  const item = (i) => ({
    toolUnitId: null,
    packageId: null,
    damageLevel: null,
    actualReturnTime: null,
    ...i,
  });
  const bookingItems = [
    item({
      id: 1,
      bookingId: 1,
      toolId: 3,
      toolUnitId: 4,
      hourlyPriceAtBooking: 10,
      dailyPriceAtBooking: 150,
      priceAtBooking: 150,
      depositAmountAtBooking: 500,
      protectionFeeAtBooking: 0,
    }),
    item({
      id: 2,
      bookingId: 2,
      toolId: 1,
      toolUnitId: 1,
      hourlyPriceAtBooking: 15,
      dailyPriceAtBooking: 240,
      priceAtBooking: 45,
      depositAmountAtBooking: 1000,
      protectionFeeAtBooking: 0,
    }),
    item({
      id: 3,
      bookingId: 3,
      toolId: 1,
      toolUnitId: 2,
      hourlyPriceAtBooking: 15,
      dailyPriceAtBooking: 240,
      priceAtBooking: 240,
      depositAmountAtBooking: 1000,
      protectionFeeAtBooking: 50,
    }),
  ];

  // ── Operations scenario (P6–P8), all for رنا (id 8), on tools the checkout tests leave
  // alone. Times are relative to the seed clock so the dashboard always has content.
  const ago = (ms) => iso(nowMs - ms);
  const later = (ms) => iso(nowMs + ms);
  const ops = [
    // B4: handover today, in 2 h (grinder GRD-01).
    {
      id: 4,
      status: 'CONFIRMED',
      rentalType: 'HOUR',
      startTime: later(2 * HOUR),
      endTime: later(6 * HOUR),
      createdAt: ago(DAY),
    },
    // B5: out since yesterday, ends in 2 h (ending soon), delivery + collection (vacuum VAC-02).
    {
      id: 5,
      status: 'ACTIVE',
      rentalType: 'DAY',
      startTime: ago(22 * HOUR),
      endTime: later(2 * HOUR),
      deliveryMethod: 'DELIVERY',
      returnMethod: 'COLLECTION',
      createdAt: ago(2 * DAY),
    },
    // B6: overdue by 3 h, with protection and an accepted technician (polisher PLS-01).
    {
      id: 6,
      status: 'ACTIVE',
      rentalType: 'DAY',
      startTime: ago(27 * HOUR),
      endTime: ago(3 * HOUR),
      createdAt: ago(3 * DAY),
    },
    // B7: returned last week; owner's saw (earning PENDING) and a completed technician visit not yet paid.
    {
      id: 7,
      status: 'RETURNED',
      rentalType: 'DAY',
      startTime: ago(8 * DAY),
      endTime: ago(7 * DAY),
      createdAt: ago(9 * DAY),
    },
    // B8: in 3 days with an OPEN technician request (folding ladder LAD-02).
    {
      id: 8,
      status: 'CONFIRMED',
      rentalType: 'DAY',
      startTime: later(3 * DAY),
      endTime: later(4 * DAY),
      createdAt: ago(HOUR),
    },
    // B9: started 1 h ago, not handed over yet; its technician request is UNFULFILLED (saw).
    {
      id: 9,
      status: 'CONFIRMED',
      rentalType: 'HOUR',
      startTime: ago(HOUR),
      endTime: later(2 * HOUR),
      createdAt: ago(DAY),
    },
  ].map((b) => booking({ code: `KH-${1000 + b.id}`, customerId: 8, ...b }));
  bookings.push(...ops);

  const opsItem = (id, bookingId, toolId, toolUnitId, rentalType, duration, extra = {}) => {
    const t = tools.find((x) => x.id === toolId);
    return item({
      id,
      bookingId,
      toolId,
      toolUnitId,
      hourlyPriceAtBooking: t.hourlyPrice,
      dailyPriceAtBooking: t.dailyPrice,
      priceAtBooking: (rentalType === 'DAY' ? t.dailyPrice : t.hourlyPrice) * duration,
      depositAmountAtBooking: t.depositAmount,
      protectionFeeAtBooking: 0,
      ...extra,
    });
  };
  bookingItems.push(
    opsItem(4, 4, 7, 8, 'HOUR', 4),
    opsItem(5, 5, 9, 10, 'DAY', 1),
    opsItem(6, 6, 10, 11, 'DAY', 1, { protectionFeeAtBooking: 120 }),
    opsItem(7, 7, 2, 3, 'DAY', 1, {
      damageLevel: 'NONE',
      actualReturnTime: ago(7 * DAY - 30 * 60_000),
    }),
    opsItem(8, 8, 8, 9, 'DAY', 1),
    opsItem(9, 9, 2, 3, 'HOUR', 3),
  );
  // Units out with ACTIVE bookings are RENTED (C5).
  toolUnits.find((u) => u.id === 10).status = 'RENTED';
  toolUnits.find((u) => u.id === 11).status = 'RENTED';

  const bookingDeliveries = [
    {
      id: 1,
      bookingId: 5,
      addressText: 'المالكي، شارع عبد الرحيم، بناء 4، الطابق 2',
      latitude: 33.5225,
      longitude: 36.2785,
      deliveryAmount: 3000,
      collectionAmount: 3000,
      driverName: 'أبو أحمد',
      driverPhone: '0944000111',
    },
  ];

  const technicianAssignments = [
    {
      id: 1,
      bookingId: 6,
      technicianId: 5,
      technicianFee: 1000,
      commissionRateAtBooking: 60,
      status: 'ACCEPTED',
      acceptedAt: ago(2 * DAY),
      completedAt: null,
      createdAt: ago(3 * DAY),
    },
    {
      id: 2,
      bookingId: 7,
      technicianId: 5,
      technicianFee: 2000,
      commissionRateAtBooking: 60,
      status: 'COMPLETED',
      acceptedAt: ago(9 * DAY),
      completedAt: ago(8 * DAY - 2 * HOUR),
      createdAt: ago(9 * DAY),
    },
    {
      id: 3,
      bookingId: 8,
      technicianId: null,
      technicianFee: 0,
      commissionRateAtBooking: 60,
      status: 'OPEN',
      acceptedAt: null,
      completedAt: null,
      createdAt: ago(HOUR),
    },
    {
      id: 4,
      bookingId: 9,
      technicianId: null,
      technicianFee: 2000,
      commissionRateAtBooking: 60,
      status: 'OPEN',
      acceptedAt: null,
      completedAt: null,
      createdAt: ago(DAY),
    },
  ];

  const inspection = (id, bookingItemId, handoverAt, kind, returned = null) => ({
    id,
    bookingItemId,
    handoverImageUrl: placeholderImage(kind, 0),
    handoverNotes: null,
    handoverAdminId: 1,
    handoverAt,
    returnImageUrl: returned ? placeholderImage(kind, 2) : null,
    returnNotes: null,
    returnAdminId: returned ? 1 : null,
    returnAt: returned,
  });
  const inspections = [
    inspection(1, 5, ago(22 * HOUR), 'vacuum'),
    inspection(2, 6, ago(27 * HOUR), 'polisher'),
    inspection(3, 7, ago(8 * DAY), 'saw', ago(7 * DAY - 30 * 60_000)),
  ];

  const pay = (id, bookingId, type, amount, createdAt, recipientUserId = null) => ({
    id,
    bookingId,
    recipientUserId,
    type,
    amount,
    createdByAdminId: 1,
    createdAt,
  });
  const payments = [
    pay(1, 5, 'RENT', 220, ago(22 * HOUR)),
    pay(2, 5, 'DEPOSIT', 900, ago(22 * HOUR)),
    pay(3, 5, 'DELIVERY_FEE', 3000, ago(22 * HOUR)),
    pay(4, 5, 'COLLECTION_FEE', 3000, ago(22 * HOUR)),
    pay(5, 6, 'RENT', 450, ago(27 * HOUR)),
    pay(6, 6, 'DEPOSIT', 2500, ago(27 * HOUR)),
    pay(7, 6, 'PROTECTION_FEE', 120, ago(27 * HOUR)),
    pay(8, 6, 'TECHNICIAN_FEE', 1000, ago(27 * HOUR)),
    pay(9, 7, 'RENT', 300, ago(8 * DAY)),
    pay(10, 7, 'DEPOSIT', 1500, ago(8 * DAY)),
    pay(11, 7, 'TECHNICIAN_FEE', 2000, ago(8 * DAY)),
    pay(12, 7, 'DEPOSIT_REFUND', 1500, ago(7 * DAY)),
  ];

  // C62: ليلى's 40 % of the saw's rent, due since the handover of B7.
  const ownerEarnings = [
    {
      id: 1,
      ownerId: 4,
      bookingItemId: 7,
      amount: 120,
      commissionRateAtBooking: 40,
      status: 'PENDING',
      paidAt: null,
      createdAt: ago(8 * DAY),
    },
  ];

  return {
    users,
    categories,
    tools,
    toolImages,
    toolUnits,
    packages,
    packageTools,
    settings,
    // Server carts (khan-api Full): one live cart per customer, with held units.
    carts: [],
    bookings,
    bookingItems,
    bookingPackages: [],
    bookingDeliveries,
    technicianAssignments,
    payments,
    inspections,
    ownerEarnings,
    media: [],
    /** Auth support tables (not in the ERD; see OQ-02). */
    otpRequests: [],
    sessions: [],
  };
}
