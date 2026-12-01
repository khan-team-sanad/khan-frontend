import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import { hashPassword, passwordProblem } from '../rules/auth';
import { isMultipleOf5, roundTo5 } from '../rules/money';
import { authenticate, readJson } from './guard';
import { paymentView } from './admin';
import { API, error, json, noContent, paged, withMockBehaviour } from './respond';

/**
 * Admin management (docs/api-contract.md §3.7; C2, C11, C12, C19, C21, C25, C38, C40, C43,
 * C59–C66, G9; OQ-04, OQ-29).
 */
const PHONE = /^09\d{8}$/;
const MANUAL_UNIT_STATUSES = ['AVAILABLE', 'MAINTENANCE', 'LOST'];

const fail = (status, code, message, fields) => error(status, code, message, fields);
const notFound = (what = 'العنصر') => fail(404, 'NOT_FOUND', `لم نجد ${what}.`);
const guard = (request) => authenticate(request, ['ADMIN']);
const now = () => mockClock.iso();

/** C32, C66: money fields are non-negative multiples of 5. Returns a fields map. */
function moneyErrors(body, keys) {
  const fields = {};
  let notFive = false;
  keys.forEach((k) => {
    const v = body[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) fields[k] = 'أدخل مبلغاً صحيحاً.';
    else if (!isMultipleOf5(v)) {
      fields[k] = 'المبلغ يجب أن يكون من مضاعفات 5.';
      notFive = true;
    }
  });
  return { fields, notFive };
}

function percentError(v) {
  return Number.isInteger(v) && v >= 0 && v <= 100 ? null : 'نسبة صحيحة من 0 إلى 100.';
}

function validationFailure(fields, notFive) {
  return notFive && Object.values(fields).every((m) => m.includes('مضاعفات 5'))
    ? fail(422, 'AMOUNT_NOT_MULTIPLE_OF_5', 'كل مبلغ يجب أن يكون من مضاعفات 5.', fields)
    : fail(422, 'VALIDATION_ERROR', 'بعض الحقول غير صالحة.', fields);
}

// ── Tools ──────────────────────────────────────────────────────────────────────────────
function unitsOf(toolId) {
  return db.filter('toolUnits', (u) => u.toolId === toolId);
}

function toolOwnerId(toolId) {
  return unitsOf(toolId).find((u) => u.ownerId)?.ownerId ?? null;
}

function adminTool(tool, { withImages = false } = {}) {
  return {
    id: tool.id,
    name: tool.name,
    description: tool.description || null,
    categoryId: tool.categoryId,
    hourlyPrice: tool.hourlyPrice,
    dailyPrice: tool.dailyPrice,
    depositAmount: tool.depositAmount,
    protectionFee: tool.protectionFee,
    technicianFee: tool.technicianFee ?? 0,
    safetyVideoUrl: tool.safetyVideoUrl ?? null,
    isActive: tool.isActive,
    unitCount: unitsOf(tool.id).length,
    ownerId: toolOwnerId(tool.id),
    createdAt: tool.createdAt,
    updatedAt: tool.updatedAt,
    ...(withImages
      ? {
          images: db
            .filter('toolImages', (i) => i.toolId === tool.id)
            .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.id - b.id)
            .map((i) => ({ id: i.id, url: i.imageUrl, isPrimary: i.isPrimary })),
        }
      : {}),
  };
}

const TOOL_MONEY = ['hourlyPrice', 'dailyPrice', 'depositAmount', 'protectionFee', 'technicianFee'];

function validateTool(body) {
  const { fields, notFive } = moneyErrors(body, TOOL_MONEY);
  if (!String(body.name ?? '').trim()) fields.name = 'اكتب اسم الأداة.';
  if (!db.findById('categories', body.categoryId)) fields.categoryId = 'اختر القسم.';
  if (body.safetyVideoUrl) {
    try {
      const u = new URL(body.safetyVideoUrl);
      if (!/^https?:$/.test(u.protocol)) throw new Error('protocol');
    } catch {
      fields.safetyVideoUrl = 'رابط غير صالح.';
    }
  }
  if (typeof body.isActive !== 'boolean') fields.isActive = 'حدّد حالة التفعيل.';
  return Object.keys(fields).length ? validationFailure(fields, notFive) : null;
}

function toolRow(body) {
  return {
    name: body.name.trim(),
    description: body.description?.trim() || '',
    categoryId: Number(body.categoryId),
    hourlyPrice: body.hourlyPrice,
    dailyPrice: body.dailyPrice,
    depositAmount: body.depositAmount,
    protectionFee: body.protectionFee,
    technicianFee: body.technicianFee,
    safetyVideoUrl: body.safetyVideoUrl || null,
    isActive: body.isActive,
    updatedAt: now(),
  };
}

async function uploadUrl(request) {
  try {
    const file = (await request.clone().formData()).get('file');
    if (file && typeof file !== 'string') {
      return typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(file)
        : `mock://img/${Date.now()}`;
    }
  } catch {
    if (/name="file"; filename=/.test(await request.text())) return `mock://img/${Date.now()}`;
  }
  return null;
}

// ── Units ──────────────────────────────────────────────────────────────────────────────
function unitView(u) {
  const owner = u.ownerId ? db.findById('users', u.ownerId) : null;
  return {
    id: u.id,
    toolId: u.toolId,
    code: u.code,
    status: u.status,
    ownerId: u.ownerId ?? null,
    ownerName: owner?.fullName ?? null,
    ownerCommissionRate: u.ownerCommissionRate ?? null,
    createdAt: u.createdAt,
  };
}

/** Future CONFIRMED bookings on a unit (C38). */
function affectedForUnit(unitId) {
  const nowMs = mockClock.nowMs();
  return db
    .filter('bookingItems', (bi) => bi.toolUnitId === unitId)
    .map((bi) => db.findById('bookings', bi.bookingId))
    .filter((b) => b && b.status === 'CONFIRMED' && Date.parse(b.endTime) > nowMs)
    .filter((b, i, arr) => arr.findIndex((x) => x.id === b.id) === i)
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    .map((b) => {
      const c = db.findById('users', b.customerId);
      return {
        bookingId: b.id,
        code: b.code,
        status: b.status,
        startTime: b.startTime,
        endTime: b.endTime,
        customerName: c?.fullName ?? null,
        customerPhone: c?.phone,
      };
    });
}

function validateUnit(body, { toolId, unitId, current }) {
  const fields = {};
  const code = String(body.code ?? '')
    .trim()
    .toUpperCase();
  if (!code) fields.code = 'اكتب كود القطعة.';
  else if (db.find('toolUnits', (u) => u.code.toUpperCase() === code && u.id !== unitId))
    fields.code = 'الكود مستعمل.';
  if (current?.status === 'RENTED') {
    if (body.status !== 'RENTED') fields.status = 'القطعة عند زبون الآن: تتغير حالتها بالإرجاع.';
  } else if (!MANUAL_UNIT_STATUSES.includes(body.status)) {
    fields.status = 'الحالة: متاحة أو صيانة أو مفقودة. «مؤجَّرة» تُضبط بالتسليم وحده.';
  }
  const ownerId = body.ownerId ?? null;
  if (ownerId !== null) {
    const owner = db.findById('users', ownerId);
    if (!owner || owner.role !== 'OWNER') fields.ownerId = 'اختر صاحب أداة.';
    const rateErr = percentError(body.ownerCommissionRate);
    if (rateErr) fields.ownerCommissionRate = rateErr; // C65
  }
  // OQ-04: a model's units belong to the company or to one owner.
  const others = unitsOf(toolId).filter((u) => u.id !== unitId);
  if (others.some((u) => (u.ownerId ?? null) !== ownerId)) {
    fields.ownerId = 'قطع الموديل كلها للشركة أو لمالك واحد. أنشئ موديلاً مستقلاً لأداة المالك.';
  }
  if (Object.keys(fields).length)
    return fail(422, 'VALIDATION_ERROR', 'بعض الحقول غير صالحة.', fields);
  // C12: a tool inside a package cannot become an owner's tool.
  if (ownerId !== null && db.find('packageTools', (pt) => pt.toolId === toolId)) {
    return fail(422, 'PACKAGE_OWNER_TOOL', 'هذه الأداة ضمن باقة، والباقات لأدوات الشركة فقط.');
  }
  return null;
}

// ── Packages ───────────────────────────────────────────────────────────────────────────
function adminPackage(p) {
  return {
    id: p.id,
    name: p.name,
    description: p.description || null,
    imageUrl: p.imageUrl ?? null,
    hourlyPrice: p.hourlyPrice,
    dailyPrice: p.dailyPrice,
    toolIds: db.filter('packageTools', (pt) => pt.packageId === p.id).map((pt) => pt.toolId),
  };
}

function validatePackage(body) {
  const { fields, notFive } = moneyErrors(body, ['hourlyPrice', 'dailyPrice']);
  if (!String(body.name ?? '').trim()) fields.name = 'اكتب اسم الباقة.';
  const ids = Array.isArray(body.toolIds) ? [...new Set(body.toolIds.map(Number))] : [];
  if (ids.length < 2) fields.toolIds = 'اختر أداتين على الأقل.';
  else if (ids.some((id) => !db.findById('tools', id))) fields.toolIds = 'أداة غير معروفة.';
  if (Object.keys(fields).length) return { error: validationFailure(fields, notFive) };
  const ownerTool = ids.map((id) => db.findById('tools', id)).find((t) => toolOwnerId(t.id));
  if (ownerTool) {
    return {
      error: fail(
        422,
        'PACKAGE_OWNER_TOOL',
        `«${ownerTool.name}» أداة مالك، والباقات لأدوات الشركة فقط (C12).`,
        {
          toolIds: 'أداة مالك.',
        },
      ),
    };
  }
  return { ids };
}

function savePackageTools(packageId, ids) {
  db.remove('packageTools', (pt) => pt.packageId === packageId);
  ids.forEach((toolId) => db.insert('packageTools', { packageId, toolId }));
}

// ── Users ──────────────────────────────────────────────────────────────────────────────
function adminUser(u) {
  return {
    id: u.id,
    phone: u.phone,
    fullName: u.fullName ?? null,
    role: u.role,
    isBanned: Boolean(u.isBanned),
    noShowCount: db.filter('bookings', (b) => b.customerId === u.id && b.status === 'NO_SHOW')
      .length, // OQ-05
    createdAt: u.createdAt,
  };
}

// ── Earnings ───────────────────────────────────────────────────────────────────────────
function earningView(e) {
  const item = db.findById('bookingItems', e.bookingItemId);
  const booking = item ? db.findById('bookings', item.bookingId) : null;
  const unit = item?.toolUnitId ? db.findById('toolUnits', item.toolUnitId) : null;
  const tool = item ? db.findById('tools', item.toolId) : null;
  const owner = db.findById('users', e.ownerId);
  return {
    id: e.id,
    ownerId: e.ownerId,
    ownerName: owner?.fullName ?? null,
    bookingCode: booking?.code ?? '—',
    toolName: tool?.name ?? '—',
    unitCode: unit?.code ?? '—',
    amount: e.amount,
    commissionRateAtBooking: e.commissionRateAtBooking,
    status: e.status,
    createdAt: e.createdAt,
    paidAt: e.paidAt ?? null,
  };
}

function settingsView() {
  const get = (k) => db.find('settings', (s) => s.key === k);
  const rows = ['technicianCommissionRate', 'pricePerKm', 'minimumDeliveryFee'].map(get);
  return {
    technicianCommissionRate: rows[0].value,
    pricePerKm: rows[1].value,
    minimumDeliveryFee: rows[2].value,
    updatedAt:
      rows
        .map((r) => r.updatedAt)
        .sort()
        .at(-1) ?? null,
  };
}

const pageArgs = (url) => ({
  page: url.searchParams.get('page'),
  pageSize: url.searchParams.get('pageSize'),
});

const route = (method, path, resolver) =>
  http[method](
    `${API}${path}`,
    withMockBehaviour(async (info) => {
      const auth = guard(info.request);
      if (auth.response) return auth.response;
      return resolver({ ...info, admin: auth.user });
    }),
  );

export const adminManageHandlers = [
  // Tools
  route('get', '/admin/tools', ({ request }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get('q')?.trim();
    const categoryId = url.searchParams.get('categoryId');
    const isActive = url.searchParams.get('isActive');
    const rows = db
      .table('tools')
      .filter((t) => !q || t.name.includes(q))
      .filter((t) => !categoryId || String(t.categoryId) === categoryId)
      .filter((t) => !isActive || String(t.isActive) === isActive)
      .sort((a, b) => a.id - b.id)
      .map((t) => adminTool(t));
    return json(paged(rows, pageArgs(url)));
  }),
  route('post', '/admin/tools', async ({ request }) => {
    const body = await readJson(request);
    const invalid = validateTool(body);
    if (invalid) return invalid;
    const tool = db.insert('tools', { ...toolRow(body), createdAt: now() });
    return json(adminTool(tool, { withImages: true }), { status: 201 });
  }),
  route('get', '/admin/tools/:id', ({ params }) => {
    const tool = db.findById('tools', params.id);
    return tool ? json(adminTool(tool, { withImages: true })) : notFound('الأداة');
  }),
  route('put', '/admin/tools/:id', async ({ request, params }) => {
    const tool = db.findById('tools', params.id);
    if (!tool) return notFound('الأداة');
    const body = await readJson(request);
    const invalid = validateTool(body);
    if (invalid) return invalid;
    return json(adminTool(db.update('tools', tool.id, toolRow(body)), { withImages: true }));
  }),
  route('delete', '/admin/tools/:id', ({ params }) => {
    const tool = db.findById('tools', params.id);
    if (!tool) return notFound('الأداة');
    if (
      db.find('bookingItems', (bi) => bi.toolId === tool.id) ||
      db.find('packageTools', (pt) => pt.toolId === tool.id)
    ) {
      return fail(422, 'INVALID_STATE', 'للأداة حجوزات أو هي ضمن باقة: عطّلها بدل حذفها.');
    }
    db.transaction(() => {
      db.remove('toolUnits', (u) => u.toolId === tool.id);
      db.remove('toolImages', (i) => i.toolId === tool.id);
      db.remove('tools', (t) => t.id === tool.id);
    });
    return noContent();
  }),
  route('post', '/admin/tools/:id/images', async ({ request, params }) => {
    const tool = db.findById('tools', params.id);
    if (!tool) return notFound('الأداة');
    const url = await uploadUrl(request);
    if (!url) return fail(422, 'VALIDATION_ERROR', 'اختر صورة.', { file: 'الصورة مطلوبة.' });
    const first = !db.find('toolImages', (i) => i.toolId === tool.id);
    db.insert('toolImages', { toolId: tool.id, imageUrl: url, isPrimary: first });
    return json(adminTool(tool, { withImages: true }), { status: 201 });
  }),
  route('patch', '/admin/tools/:id/images/:imageId', ({ params }) => {
    const tool = db.findById('tools', params.id);
    const image = db.find(
      'toolImages',
      (i) => String(i.id) === params.imageId && i.toolId === tool?.id,
    );
    if (!tool || !image) return notFound('الصورة');
    db.transaction(() =>
      db
        .filter('toolImages', (i) => i.toolId === tool.id)
        .forEach((i) => db.update('toolImages', i.id, { isPrimary: i.id === image.id })),
    );
    return json(adminTool(tool, { withImages: true }));
  }),
  route('delete', '/admin/tools/:id/images/:imageId', ({ params }) => {
    const tool = db.findById('tools', params.id);
    const image = db.find(
      'toolImages',
      (i) => String(i.id) === params.imageId && i.toolId === tool?.id,
    );
    if (!tool || !image) return notFound('الصورة');
    db.transaction(() => {
      db.remove('toolImages', (i) => i.id === image.id);
      const next = db.find('toolImages', (i) => i.toolId === tool.id);
      if (image.isPrimary && next) db.update('toolImages', next.id, { isPrimary: true });
    });
    return json(adminTool(tool, { withImages: true }));
  }),

  // Units
  route('get', '/admin/tools/:id/units', ({ params }) => {
    const tool = db.findById('tools', params.id);
    return tool ? json(unitsOf(tool.id).map(unitView)) : notFound('الأداة');
  }),
  route('post', '/admin/tools/:id/units', async ({ request, params }) => {
    const tool = db.findById('tools', params.id);
    if (!tool) return notFound('الأداة');
    const body = await readJson(request);
    const invalid = validateUnit(body, { toolId: tool.id, unitId: null, current: null });
    if (invalid) return invalid;
    const unit = db.insert('toolUnits', {
      toolId: tool.id,
      code: body.code.trim().toUpperCase(),
      status: body.status,
      ownerId: body.ownerId ?? null,
      ownerCommissionRate: body.ownerId ? body.ownerCommissionRate : null,
      createdAt: now(),
    });
    return json(unitView(unit), { status: 201 });
  }),
  route('put', '/admin/units/:id', async ({ request, params }) => {
    const unit = db.findById('toolUnits', params.id);
    if (!unit) return notFound('القطعة');
    const body = await readJson(request);
    const invalid = validateUnit(body, { toolId: unit.toolId, unitId: unit.id, current: unit });
    if (invalid) return invalid;
    // C38: MAINTENANCE or LOST never cancels a booking; the affected list is shown instead.
    const updated = db.update('toolUnits', unit.id, {
      code: body.code.trim().toUpperCase(),
      status: body.status,
      ownerId: body.ownerId ?? null,
      ownerCommissionRate: body.ownerId ? body.ownerCommissionRate : null,
    });
    return json(unitView(updated));
  }),
  route('get', '/admin/units/:id/affected-bookings', ({ params }) => {
    const unit = db.findById('toolUnits', params.id);
    return unit ? json(affectedForUnit(unit.id)) : notFound('القطعة');
  }),

  // Packages
  route('get', '/admin/packages', () => json(db.table('packages').map(adminPackage))),
  route('post', '/admin/packages', async ({ request }) => {
    const body = await readJson(request);
    const { error: invalid, ids } = validatePackage(body);
    if (invalid) return invalid;
    const pkg = db.transaction(() => {
      const p = db.insert('packages', {
        name: body.name.trim(),
        description: body.description?.trim() || '',
        imageUrl: body.imageUrl ?? null,
        hourlyPrice: body.hourlyPrice,
        dailyPrice: body.dailyPrice,
        createdAt: now(),
        updatedAt: now(),
      });
      savePackageTools(p.id, ids);
      return p;
    });
    return json(adminPackage(pkg), { status: 201 });
  }),
  route('put', '/admin/packages/:id', async ({ request, params }) => {
    const pkg = db.findById('packages', params.id);
    if (!pkg) return notFound('الباقة');
    const body = await readJson(request);
    const { error: invalid, ids } = validatePackage(body);
    if (invalid) return invalid;
    const updated = db.transaction(() => {
      const p = db.update('packages', pkg.id, {
        name: body.name.trim(),
        description: body.description?.trim() || '',
        imageUrl: body.imageUrl ?? pkg.imageUrl ?? null,
        hourlyPrice: body.hourlyPrice,
        dailyPrice: body.dailyPrice,
        updatedAt: now(),
      });
      savePackageTools(p.id, ids);
      return p;
    });
    return json(adminPackage(updated));
  }),
  route('delete', '/admin/packages/:id', ({ params }) => {
    const pkg = db.findById('packages', params.id);
    if (!pkg) return notFound('الباقة');
    if (
      db.find('bookingPackages', (bp) => bp.packageId === pkg.id) ||
      db.find('bookingItems', (bi) => bi.packageId === pkg.id)
    ) {
      return fail(422, 'INVALID_STATE', 'للباقة حجوزات، فلا تُحذف.');
    }
    db.transaction(() => {
      db.remove('packageTools', (pt) => pt.packageId === pkg.id);
      db.remove('packages', (p) => p.id === pkg.id);
    });
    return noContent();
  }),

  // Categories
  route('get', '/admin/categories', () =>
    json(
      db.table('categories').map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description || null,
        toolCount: db.filter('tools', (t) => t.categoryId === c.id).length,
      })),
    ),
  ),
  ...['post', 'put'].map((method) =>
    route(
      method,
      method === 'post' ? '/admin/categories' : '/admin/categories/:id',
      async ({ request, params }) => {
        const existing = method === 'put' ? db.findById('categories', params.id) : null;
        if (method === 'put' && !existing) return notFound('القسم');
        const body = await readJson(request);
        const name = String(body.name ?? '').trim();
        const fields = {};
        if (!name) fields.name = 'اكتب اسم القسم.';
        else if (db.find('categories', (c) => c.name === name && c.id !== existing?.id))
          fields.name = 'الاسم مستعمل.';
        if (Object.keys(fields).length)
          return fail(422, 'VALIDATION_ERROR', 'بعض الحقول غير صالحة.', fields);
        const row = { name, description: body.description?.trim() || null, updatedAt: now() };
        const saved = existing
          ? db.update('categories', existing.id, row)
          : db.insert('categories', row);
        return json(
          {
            id: saved.id,
            name: saved.name,
            description: saved.description,
            toolCount: db.filter('tools', (t) => t.categoryId === saved.id).length,
          },
          { status: existing ? 200 : 201 },
        );
      },
    ),
  ),
  route('delete', '/admin/categories/:id', ({ params }) => {
    const cat = db.findById('categories', params.id);
    if (!cat) return notFound('القسم');
    if (db.find('tools', (t) => t.categoryId === cat.id)) {
      return fail(422, 'INVALID_STATE', 'في القسم أدوات: انقلها إلى قسم آخر أولاً.');
    }
    db.remove('categories', (c) => c.id === cat.id);
    return noContent();
  }),

  // Users
  route('get', '/admin/users', ({ request }) => {
    const url = new URL(request.url);
    const role = url.searchParams.get('role');
    const q = url.searchParams.get('q')?.trim();
    const rows = db
      .table('users')
      .filter((u) => !role || u.role === role)
      .filter((u) => !q || u.phone.includes(q) || (u.fullName ?? '').includes(q))
      .sort((a, b) => a.id - b.id)
      .map(adminUser);
    return json(paged(rows, pageArgs(url)));
  }),
  route('post', '/admin/users', async ({ request }) => {
    const body = await readJson(request);
    const fields = {};
    if (!PHONE.test(String(body.phone ?? ''))) fields.phone = 'رقم سوري يبدأ بـ 09 من 10 أرقام.';
    if (!String(body.fullName ?? '').trim()) fields.fullName = 'اكتب الاسم.';
    if (!['OWNER', 'TECHNICIAN'].includes(body.role)) fields.role = 'صاحب أداة أو فني.';
    const pwd = passwordProblem(String(body.password ?? ''));
    if (pwd) fields.password = pwd;
    if (Object.keys(fields).length)
      return fail(422, 'VALIDATION_ERROR', 'بعض الحقول غير صالحة.', fields);
    if (db.find('users', (u) => u.phone === body.phone)) {
      return fail(409, 'PHONE_ALREADY_REGISTERED', 'هذا الرقم مسجل من قبل.', {
        phone: 'الرقم مسجل.',
      });
    }
    const user = db.insert('users', {
      phone: body.phone,
      fullName: body.fullName.trim(),
      role: body.role,
      isBanned: false,
      passwordHash: hashPassword(body.password),
      createdAt: now(),
    });
    return json(adminUser(user), { status: 201 });
  }),
  route('get', '/admin/users/:id', ({ params }) => {
    const user = db.findById('users', params.id);
    return user ? json(adminUser(user)) : notFound('المستخدم');
  }),
  route('put', '/admin/users/:id/ban', async ({ request, params, admin }) => {
    const user = db.findById('users', params.id);
    if (!user) return notFound('المستخدم');
    if (user.role === 'ADMIN' || user.id === admin.id) {
      return fail(422, 'VALIDATION_ERROR', 'لا يُحظر حساب أدمن.');
    }
    const { isBanned } = await readJson(request);
    if (typeof isBanned !== 'boolean') return fail(422, 'VALIDATION_ERROR', 'قيمة غير صالحة.');
    return json(adminUser(db.update('users', user.id, { isBanned }))); // C43
  }),

  // Owner earnings (C59)
  route('get', '/admin/owner-earnings', ({ request }) => {
    const url = new URL(request.url);
    const ownerId = url.searchParams.get('ownerId');
    const status = url.searchParams.get('status');
    const rows = db
      .table('ownerEarnings')
      .filter((e) => !ownerId || String(e.ownerId) === ownerId)
      .filter((e) => !status || e.status === status)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map(earningView);
    return json(paged(rows, pageArgs(url)));
  }),
  route('post', '/admin/owner-earnings/payout', async ({ request, admin }) => {
    const { earningIds } = await readJson(request);
    if (!Array.isArray(earningIds) || !earningIds.length) {
      return fail(422, 'VALIDATION_ERROR', 'اختر أرباحاً لصرفها.', { earningIds: 'مطلوب.' });
    }
    const result = db.transaction(() => {
      const rows = earningIds.map((id) => db.findById('ownerEarnings', id));
      if (rows.some((r) => !r)) return { error: notFound('بعض الأرباح') };
      if (rows.some((r) => r.status !== 'PENDING')) {
        return { error: fail(409, 'ALREADY_PAID', 'بعض هذه الأرباح صُرف من قبل.') };
      }
      if (new Set(rows.map((r) => r.ownerId)).size > 1) {
        return { error: fail(422, 'VALIDATION_ERROR', 'اختر أرباح مالك واحد في كل صرف.') };
      }
      const at = now();
      rows.forEach((r) => db.update('ownerEarnings', r.id, { status: 'PAID', paidAt: at }));
      const payment = db.insert('payments', {
        bookingId: null, // OQ-29
        recipientUserId: rows[0].ownerId,
        type: 'OWNER_PAYOUT',
        amount: roundTo5(rows.reduce((a, r) => a + r.amount, 0)),
        createdByAdminId: admin.id,
        createdAt: at,
      });
      return { paidCount: rows.length, payment };
    });
    if (result.error) return result.error;
    return json({ paidCount: result.paidCount, payment: paymentView(result.payment) });
  }),

  // Payments ledger (C21)
  route('get', '/admin/payments', ({ request }) => {
    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const fromMs = from ? Date.parse(`${from}T00:00:00+03:00`) : null;
    const toMs = to ? Date.parse(`${to}T00:00:00+03:00`) + 24 * 3_600_000 : null;
    const rows = db
      .table('payments')
      .filter((p) => !type || p.type === type)
      .filter((p) => fromMs === null || Date.parse(p.createdAt) >= fromMs)
      .filter((p) => toMs === null || Date.parse(p.createdAt) < toMs)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
      .map(paymentView);
    return json(paged(rows, pageArgs(url)));
  }),

  // Settings (C65, C66): only the three Setting rows.
  route('get', '/admin/settings', () => json(settingsView())),
  route('put', '/admin/settings', async ({ request, admin }) => {
    const body = await readJson(request);
    const { fields, notFive } = moneyErrors(body, ['pricePerKm', 'minimumDeliveryFee']);
    const rateErr = percentError(body.technicianCommissionRate);
    if (rateErr) fields.technicianCommissionRate = rateErr;
    if (Object.keys(fields).length) return validationFailure(fields, notFive && !rateErr);
    const at = now();
    db.transaction(() =>
      ['technicianCommissionRate', 'pricePerKm', 'minimumDeliveryFee'].forEach((key) => {
        db.updateWhere('settings', (s) => s.key === key && s.value !== body[key], {
          value: body[key],
          updatedAt: at,
          updatedByAdminId: admin.id,
        });
      }),
    );
    return json(settingsView());
  }),
];
