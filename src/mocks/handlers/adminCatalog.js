import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import { hashPassword } from '../rules/auth';
import { roundTo5 } from '../rules/money';
import { authenticate, readJson } from './guard';
import { API, error, json, withMockBehaviour } from './respond';

/**
 * Admin dashboard management on the BACKEND's contract (khan-api collection «4. Admin
 * Dashboard», P10): users, categories, tools, tool units, tool images, packages, settings.
 * Every success is wrapped { success: true, data }. Errors keep a `code` (OQ-43) so the UI's
 * special cases stay testable. Shapes the collection leaves vague follow its prose.
 */

const ok = (data, status = 200) => json({ success: true, data }, { status });
const fail = (status, code, message, fields) => error(status, code, message, fields);
const notFound = (what = 'العنصر') => fail(404, 'NOT_FOUND', `لم نجد ${what}.`);
const now = () => mockClock.iso();
const PHONE = /^(09\d{8}|\+9639\d{8}|009639\d{8})$/;
const localPhone = (p) =>
  String(p)
    .replace(/^\+963/, '0')
    .replace(/^00963/, '0');
const int = (v) => (v === null || v === undefined || v === '' ? Number.NaN : Number(v));
const isInt = (v) => Number.isInteger(v) && v >= 0;

const route = (method, path, resolver) =>
  http[method](
    `${API}${path}`,
    withMockBehaviour(async (info) => {
      const auth = authenticate(info.request, ['ADMIN']);
      if (auth.response) return auth.response;
      return resolver({ ...info, admin: auth.user });
    }),
  );

/**
 * Fallback multipart parser. Under Node tests (jsdom + undici) `request.formData()` throws
 * although the body is valid, so the text is split by hand. Files become { name, type, size }.
 */
function parseMultipart(text, contentType) {
  const boundary = /boundary=([^;]+)/i.exec(contentType ?? '')?.[1];
  const parts = boundary ? text.split(`--${boundary}`) : [];
  return parts
    .map((part) => {
      const split = part.indexOf('\r\n\r\n');
      if (split < 0) return null;
      const head = part.slice(0, split);
      const name = /name="([^"]+)"/.exec(head)?.[1];
      if (!name) return null;
      const body = part.slice(split + 4).replace(/\r\n$/, '');
      const filename = /filename="([^"]*)"/.exec(head)?.[1];
      if (filename === undefined) return [name, body];
      const type = /content-type:\s*([^\r\n]+)/i.exec(head)?.[1] ?? 'application/octet-stream';
      return [name, { name: filename, type, size: body.length }];
    })
    .filter(Boolean);
}

/** Multipart body as { fields, files }; files keep every value of a repeated key. */
export async function readForm(request) {
  const fields = {};
  const files = {};
  let entries;
  try {
    entries = [...(await request.clone().formData()).entries()];
  } catch {
    entries = parseMultipart(await request.text(), request.headers.get('content-type'));
  }
  for (const [key, value] of entries) {
    if (typeof value === 'string') fields[key] = value;
    else (files[key] ??= []).push(value);
  }
  return { fields, files };
}

export const fileUrl = (file, folder) =>
  typeof URL.createObjectURL === 'function' && file instanceof Blob
    ? URL.createObjectURL(file)
    : `mock://${folder}/${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

// ── Views ───────────────────────────────────────────────────────────────────────────────
const names = (u) => {
  const [firstName, ...rest] = String(u.fullName ?? '').split(' ');
  return { firstName: u.firstName ?? firstName ?? null, lastName: u.lastName ?? rest.join(' ') };
};
const personView = (u) => (u ? { id: u.id, ...names(u), phone: u.phone } : null);

function userView(u) {
  return {
    id: u.id,
    ...names(u),
    phone: u.phone,
    role: u.role,
    status: u.isBanned ? 'BANNED' : 'ACTIVE',
    createdAt: u.createdAt,
  };
}

const imagesOf = (toolId) =>
  db
    .filter('toolImages', (i) => i.toolId === toolId)
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.id - b.id)
    .map((i) => ({ id: i.id, imageUrl: i.imageUrl, isPrimary: Boolean(i.isPrimary) }));

function unitView(u) {
  const tool = db.findById('tools', u.toolId);
  return {
    id: u.id,
    code: u.code,
    status: u.status,
    ownerCommissionRate: u.ownerCommissionRate ?? null,
    createdAt: u.createdAt,
    owner: personView(u.ownerId ? db.findById('users', u.ownerId) : null),
    tool: tool ? { id: tool.id, name: tool.name } : null,
  };
}

function toolRow(t) {
  const category = db.findById('categories', t.categoryId);
  const primary = imagesOf(t.id).find((i) => i.isPrimary);
  return {
    id: t.id,
    name: t.name,
    hourlyPrice: t.hourlyPrice,
    dailyPrice: t.dailyPrice,
    depositAmount: t.depositAmount,
    technicianFee: t.technicianFee ?? 0,
    category: category ? { id: category.id, name: category.name } : null,
    images: primary ? [{ id: primary.id, imageUrl: primary.imageUrl }] : [],
    isActive: t.isActive,
    createdAt: t.createdAt,
    _count: { units: db.filter('toolUnits', (u) => u.toolId === t.id).length },
  };
}

function toolFull(t) {
  return {
    ...toolRow(t),
    description: t.description || null,
    safetyVideoUrl: t.safetyVideoUrl ?? null,
    images: imagesOf(t.id),
    units: db.filter('toolUnits', (u) => u.toolId === t.id).map(unitView),
    packageTools: db
      .filter('packageTools', (pt) => pt.toolId === t.id)
      .map((pt) => ({ quantity: pt.quantity ?? 1, package: db.findById('packages', pt.packageId) }))
      .filter((pt) => pt.package)
      .map((pt) => ({
        quantity: pt.quantity,
        package: { id: pt.package.id, name: pt.package.name },
      })),
  };
}

function packageView(p) {
  return {
    id: p.id,
    name: p.name,
    description: p.description || null,
    imageUrl: p.imageUrl ?? null,
    hourlyPrice: p.hourlyPrice,
    dailyPrice: p.dailyPrice,
    isActive: p.isActive ?? true,
    packageTools: db
      .filter('packageTools', (pt) => pt.packageId === p.id)
      .map((pt) => {
        const t = db.findById('tools', pt.toolId);
        return {
          quantity: pt.quantity ?? 1,
          tool: t ? { id: t.id, name: t.name, isActive: t.isActive } : null,
        };
      }),
  };
}

const categoryView = (c) => ({
  id: c.id,
  name: c.name,
  description: c.description || null,
  _count: { tools: db.filter('tools', (t) => t.categoryId === c.id).length },
});

const settingView = (s) => ({ key: s.key, value: s.value, updatedAt: s.updatedAt });

// ── Validation ──────────────────────────────────────────────────────────────────────────
function moneyFields(body, keys, { optional = false } = {}) {
  const fields = {};
  keys.forEach((k) => {
    if (optional && body[k] === undefined) return;
    if (!isInt(int(body[k]))) fields[k] = 'أدخل مبلغاً صحيحاً.';
  });
  return fields;
}

const invalid = (fields) =>
  Object.keys(fields).length
    ? fail(400, 'VALIDATION_ERROR', 'بعض الحقول غير صالحة.', fields)
    : null;

function codeTaken(code, exceptId = null) {
  const c = String(code).trim().toUpperCase();
  return Boolean(db.find('toolUnits', (u) => u.code.toUpperCase() === c && u.id !== exceptId));
}

function ownerProblem(ownerId, rate) {
  if (ownerId === undefined || ownerId === null || ownerId === '') return null;
  const owner = db.findById('users', Number(ownerId));
  if (!owner || owner.role !== 'OWNER') return { ownerId: 'اختر صاحب أداة.' };
  if (!(Number.isInteger(rate) && rate >= 0 && rate <= 100))
    return { ownerCommissionRate: 'نسبة صحيحة من 0 إلى 100.' };
  return null;
}

/** Mock-only: protection per tool for the (still mocked) booking rules (OQ-41). */
function protectionFeeFor(dailyPrice) {
  const pct = db.find('settings', (s) => s.key === 'PROTECTION_FEE_PERCENT')?.value ?? 0;
  return roundTo5((dailyPrice * pct) / 100);
}

export const adminCatalogHandlers = [
  // ── Users ──
  route('get', '/admin/users', () => ok(db.table('users').map(userView))),
  route('get', '/admin/users/:id', ({ params }) => {
    const u = db.findById('users', params.id);
    return u ? ok(userView(u)) : notFound('المستخدم');
  }),
  route('post', '/admin/users', async ({ request }) => {
    const b = await readJson(request);
    const fields = {};
    if (!String(b.firstName ?? '').trim()) fields.firstName = 'اكتب الاسم الأول.';
    if (!String(b.lastName ?? '').trim()) fields.lastName = 'اكتب اسم العائلة.';
    if (!PHONE.test(String(b.phone ?? ''))) fields.phone = 'رقم سوري يبدأ بـ 09 من 10 أرقام.';
    if (String(b.password ?? '').length < 8) fields.password = 'كلمة السر 8 أحرف على الأقل.';
    if (!['OWNER', 'TECHNICIAN', 'ADMIN'].includes(b.role)) fields.role = 'نوع حساب غير صالح.';
    const bad = invalid(fields);
    if (bad) return bad;
    const phone = localPhone(b.phone);
    if (db.find('users', (u) => u.phone === phone)) {
      return fail(409, 'PHONE_ALREADY_REGISTERED', 'هذا الرقم مسجل من قبل.', {
        phone: 'الرقم مسجل.',
      });
    }
    const user = db.insert('users', {
      firstName: b.firstName.trim(),
      lastName: b.lastName.trim(),
      fullName: `${b.firstName.trim()} ${b.lastName.trim()}`,
      phone,
      role: b.role,
      isBanned: false,
      passwordHash: hashPassword(b.password),
      createdAt: now(),
    });
    return ok(userView(user), 201);
  }),
  ...['block', 'unban'].map((action) =>
    route('patch', `/admin/users/:id/${action}`, ({ params, admin }) => {
      const u = db.findById('users', params.id);
      if (!u) return notFound('المستخدم');
      if (action === 'block' && (u.role === 'ADMIN' || u.id === admin.id)) {
        return fail(400, 'VALIDATION_ERROR', 'لا يُحظر حساب أدمن.');
      }
      db.transaction(() => {
        db.update('users', u.id, { isBanned: action === 'block' });
        if (action === 'block') db.remove('sessions', (s) => s.userId === u.id);
      });
      return action === 'block'
        ? ok({ banned: true, message: 'تم حظر المستخدم.' })
        : ok({ active: true, message: 'تم رفع الحظر.' });
    }),
  ),

  // ── Categories ──
  route('get', '/admin/categories', () =>
    ok(
      [...db.table('categories')]
        .sort((a, b) => a.name.localeCompare(b.name, 'ar'))
        .map(categoryView),
    ),
  ),
  route('get', '/admin/categories/:id', ({ params }) => {
    const c = db.findById('categories', params.id);
    return c ? ok(categoryView(c)) : notFound('القسم');
  }),
  ...['post', 'patch'].map((method) =>
    route(
      method,
      method === 'post' ? '/admin/categories' : '/admin/categories/:id',
      async ({ request, params }) => {
        const existing = method === 'patch' ? db.findById('categories', params.id) : null;
        if (method === 'patch' && !existing) return notFound('القسم');
        const b = await readJson(request);
        const name = b.name === undefined && existing ? existing.name : String(b.name ?? '').trim();
        const fields = {};
        if (!name) fields.name = 'اكتب اسم القسم.';
        else if (name.length > 100) fields.name = 'الاسم 100 حرف على الأكثر.';
        else if (db.find('categories', (c) => c.name === name && c.id !== existing?.id))
          fields.name = 'الاسم مستعمل.';
        const bad = invalid(fields);
        if (bad) return bad;
        const row = {
          name,
          description:
            b.description === undefined ? (existing?.description ?? null) : b.description || null,
          updatedAt: now(),
        };
        const saved = existing
          ? db.update('categories', existing.id, row)
          : db.insert('categories', row);
        return ok(categoryView(saved), existing ? 200 : 201);
      },
    ),
  ),
  route('delete', '/admin/categories/:id', ({ params }) => {
    const c = db.findById('categories', params.id);
    if (!c) return notFound('القسم');
    if (db.find('tools', (t) => t.categoryId === c.id)) {
      return fail(409, 'CATEGORY_IN_USE', 'في القسم أدوات: انقلها إلى قسم آخر أولاً.');
    }
    db.remove('categories', (x) => x.id === c.id);
    return ok({ id: c.id });
  }),

  // ── Tools ──
  route('get', '/admin/tools', ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.trim();
    const categoryId = url.searchParams.get('categoryId');
    const isActive = url.searchParams.get('isActive');
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const limit = Math.max(1, Number(url.searchParams.get('limit')) || 10);
    const rows = db
      .table('tools')
      .filter((t) => !search || t.name.includes(search))
      .filter((t) => !categoryId || String(t.categoryId) === categoryId)
      .filter((t) => !isActive || String(t.isActive) === isActive)
      .sort((a, b) => a.id - b.id);
    return ok({
      items: rows.slice((page - 1) * limit, page * limit).map(toolRow),
      total: rows.length,
      totalPages: Math.ceil(rows.length / limit),
    });
  }),
  route('get', '/admin/tools/:id', ({ params }) => {
    const t = db.findById('tools', params.id);
    return t ? ok(toolFull(t)) : notFound('الأداة');
  }),
  route('post', '/admin/tools', async ({ request }) => {
    const { fields: f, files } = await readForm(request);
    const fields = moneyFields(f, ['hourlyPrice', 'dailyPrice', 'depositAmount']);
    if (f.technicianFee !== undefined && !isInt(int(f.technicianFee)))
      fields.technicianFee = 'أدخل مبلغاً صحيحاً.';
    if (!String(f.name ?? '').trim()) fields.name = 'اكتب اسم الأداة.';
    else if (db.find('tools', (t) => t.name === f.name.trim())) fields.name = 'الاسم مستعمل.';
    if (!db.findById('categories', Number(f.categoryId))) fields.categoryId = 'اختر القسم.';
    const image = files.image?.[0];
    if (!image) fields.image = 'الصورة الأساسية مطلوبة.';
    let units = [];
    try {
      units = JSON.parse(f.units ?? '[]');
    } catch {
      fields.units = 'قائمة القطع غير صالحة.';
    }
    if (!Array.isArray(units)) units = [];
    // FRONTEND_BREAKING_CHANGES 1.4: the copy count is the length of `units`.
    if (f.availableUnits !== undefined) fields.availableUnits = 'availableUnits لم يعد مقبولاً.';
    if (!units.length) fields.units = 'أضف قطعة واحدة على الأقل.';
    const codes = units.map((u) =>
      String(u.code ?? '')
        .trim()
        .toUpperCase(),
    );
    if (codes.some((c) => !c)) fields.units = 'لكل قطعة كود.';
    else if (new Set(codes).size !== codes.length || codes.some((c) => codeTaken(c)))
      fields.units = 'كود قطعة مكرر أو مستعمل.';
    for (const u of units) {
      const problem = ownerProblem(u.ownerId, u.ownerCommissionRate);
      if (problem) Object.assign(fields, { units: Object.values(problem)[0] });
    }
    const bad = invalid(fields);
    if (bad) return bad;
    const at = now();
    const tool = db.transaction(() => {
      const dailyPrice = int(f.dailyPrice);
      const t = db.insert('tools', {
        name: f.name.trim(),
        description: f.description?.trim() || '',
        categoryId: Number(f.categoryId),
        hourlyPrice: int(f.hourlyPrice),
        dailyPrice,
        depositAmount: int(f.depositAmount),
        protectionFee: protectionFeeFor(dailyPrice),
        technicianFee: f.technicianFee === undefined ? 0 : int(f.technicianFee),
        safetyVideoUrl: null,
        isActive: f.isActive === undefined ? true : f.isActive === 'true',
        createdAt: at,
        updatedAt: at,
      });
      db.insert('toolImages', { toolId: t.id, imageUrl: fileUrl(image, 'tools'), isPrimary: true });
      units.forEach((u, i) =>
        db.insert('toolUnits', {
          toolId: t.id,
          code: codes[i],
          status: 'AVAILABLE',
          ownerId: u.ownerId ? Number(u.ownerId) : null,
          ownerCommissionRate: u.ownerId ? u.ownerCommissionRate : null,
          createdAt: at,
        }),
      );
      return t;
    });
    return ok(toolFull(tool), 201);
  }),
  // Live since 2026-12-04 (answers 401 without a token), not in the Postman collection.
  // Assumed: refused once the tool has been booked (OQ-57).
  route('delete', '/admin/tools/:id', ({ params }) => {
    const t = db.findById('tools', params.id);
    if (!t) return notFound('الأداة');
    if (db.find('bookingItems', (bi) => bi.toolId === t.id)) {
      return fail(400, 'INVALID_STATE', 'لا يمكن حذف أداة لها حجوزات. أخفِها بدلاً من ذلك.');
    }
    db.transaction(() => {
      db.remove('toolUnits', (u) => u.toolId === t.id);
      db.remove('toolImages', (i) => i.toolId === t.id);
      db.remove('packageTools', (pt) => pt.toolId === t.id);
      db.remove('tools', (x) => x.id === t.id);
    });
    return ok({ id: t.id });
  }),
  route('patch', '/admin/tools/:id', async ({ request, params }) => {
    const t = db.findById('tools', params.id);
    if (!t) return notFound('الأداة');
    const b = await readJson(request);
    const fields = moneyFields(b, ['hourlyPrice', 'dailyPrice', 'depositAmount', 'technicianFee'], {
      optional: true,
    });
    if (b.name !== undefined && !String(b.name).trim()) fields.name = 'اكتب اسم الأداة.';
    if (b.categoryId !== undefined && !db.findById('categories', Number(b.categoryId)))
      fields.categoryId = 'اختر القسم.';
    const bad = invalid(fields);
    if (bad) return bad;
    const patch = { updatedAt: now() };
    [
      'name',
      'description',
      'hourlyPrice',
      'dailyPrice',
      'depositAmount',
      'technicianFee',
      'isActive',
    ].forEach((k) => {
      if (b[k] !== undefined) patch[k] = typeof b[k] === 'string' ? b[k].trim() : b[k];
    });
    if (b.categoryId !== undefined) patch.categoryId = Number(b.categoryId);
    if (b.dailyPrice !== undefined) patch.protectionFee = protectionFeeFor(b.dailyPrice);
    return ok(toolFull(db.update('tools', t.id, patch)));
  }),
  route('patch', '/admin/tools/:id/toggle-active', ({ params }) => {
    const t = db.findById('tools', params.id);
    if (!t) return notFound('الأداة');
    const u = db.update('tools', t.id, { isActive: !t.isActive, updatedAt: now() });
    return ok({ id: u.id, isActive: u.isActive });
  }),
  route('patch', '/admin/tools/:id/safety-video', async ({ request, params }) => {
    const t = db.findById('tools', params.id);
    if (!t) return notFound('الأداة');
    const video = (await readForm(request)).files.video?.[0];
    if (!video)
      return fail(400, 'VALIDATION_ERROR', 'اختر ملف فيديو.', { video: 'الفيديو مطلوب.' });
    const u = db.update('tools', t.id, {
      safetyVideoUrl: fileUrl(video, 'videos'),
      updatedAt: now(),
    });
    return ok({ id: u.id, name: u.name, safetyVideoUrl: u.safetyVideoUrl });
  }),

  // ── Tool units ──
  route('get', '/admin/tool-units', () =>
    ok([...db.table('toolUnits')].sort((a, b) => a.code.localeCompare(b.code)).map(unitView)),
  ),
  route('get', '/admin/tool-units/:id', ({ params }) => {
    const u = db.findById('toolUnits', params.id);
    return u ? ok(unitView(u)) : notFound('القطعة');
  }),
  route('post', '/admin/tool-units', async ({ request }) => {
    const b = await readJson(request);
    const fields = {};
    if (!db.findById('tools', Number(b.toolId))) fields.toolId = 'أداة غير معروفة.';
    const code = String(b.code ?? '')
      .trim()
      .toUpperCase();
    if (!code) fields.code = 'اكتب كود القطعة.';
    else if (code.length > 50) fields.code = 'الكود 50 حرفاً على الأكثر.';
    else if (codeTaken(code)) fields.code = 'الكود مستعمل.';
    Object.assign(fields, ownerProblem(b.ownerId, b.ownerCommissionRate) ?? {});
    const bad = invalid(fields);
    if (bad) return bad;
    const unit = db.insert('toolUnits', {
      toolId: Number(b.toolId),
      code,
      status: 'AVAILABLE',
      ownerId: b.ownerId ? Number(b.ownerId) : null,
      ownerCommissionRate: b.ownerId ? b.ownerCommissionRate : null,
      createdAt: now(),
    });
    return ok(unitView(unit), 201);
  }),
  route('patch', '/admin/tool-units/:id', async ({ request, params }) => {
    const u = db.findById('toolUnits', params.id);
    if (!u) return notFound('القطعة');
    if (u.status === 'RENTED') {
      return fail(400, 'INVALID_STATE', 'القطعة عند زبون الآن: لا تُعدَّل حتى تُرجع.');
    }
    const b = await readJson(request);
    const fields = {};
    const patch = {};
    if (b.code !== undefined) {
      const code = String(b.code).trim().toUpperCase();
      if (!code) fields.code = 'اكتب كود القطعة.';
      else if (codeTaken(code, u.id)) fields.code = 'الكود مستعمل.';
      else patch.code = code;
    }
    if (b.ownerCommissionRate !== undefined) {
      if (!u.ownerId) fields.ownerCommissionRate = 'النسبة لقطع المالكين فقط.';
      else if (!(
        Number.isInteger(b.ownerCommissionRate) &&
        b.ownerCommissionRate >= 0 &&
        b.ownerCommissionRate <= 100
      ))
        fields.ownerCommissionRate = 'نسبة صحيحة من 0 إلى 100.';
      else patch.ownerCommissionRate = b.ownerCommissionRate;
    }
    const bad = invalid(fields);
    if (bad) return bad;
    return ok(unitView(db.update('toolUnits', u.id, patch)));
  }),

  // ── Tool images ──
  route('post', '/admin/tool-images/:toolId', async ({ request, params }) => {
    const t = db.findById('tools', params.toolId);
    if (!t) return notFound('الأداة');
    const images = (await readForm(request)).files.images ?? [];
    if (!images.length) return fail(400, 'VALIDATION_ERROR', 'اختر صورة.', { images: 'مطلوبة.' });
    if (images.length > 5) return fail(400, 'VALIDATION_ERROR', 'خمس صور على الأكثر في كل مرة.');
    const hadPrimary = Boolean(db.find('toolImages', (i) => i.toolId === t.id && i.isPrimary));
    images.forEach((file, i) =>
      db.insert('toolImages', {
        toolId: t.id,
        imageUrl: fileUrl(file, 'tools'),
        isPrimary: !hadPrimary && i === 0,
      }),
    );
    return ok(imagesOf(t.id), 201);
  }),
  route('patch', '/admin/tool-images/:id/primary', ({ params }) => {
    const img = db.findById('toolImages', params.id);
    if (!img) return notFound('الصورة');
    db.transaction(() =>
      db
        .filter('toolImages', (i) => i.toolId === img.toolId)
        .forEach((i) => db.update('toolImages', i.id, { isPrimary: i.id === img.id })),
    );
    return ok({ id: img.id, imageUrl: img.imageUrl, isPrimary: true });
  }),
  route('delete', '/admin/tool-images/:id', ({ params }) => {
    const img = db.findById('toolImages', params.id);
    if (!img) return notFound('الصورة');
    if (img.isPrimary) {
      return fail(400, 'INVALID_STATE', 'هذه الصورة الأساسية: اجعل صورة أخرى أساسية أولاً.');
    }
    db.remove('toolImages', (i) => i.id === img.id);
    return ok({ id: img.id });
  }),

  // ── Packages ──
  route('get', '/admin/packages', () => ok(db.table('packages').map(packageView))),
  route('get', '/admin/packages/:id', ({ params }) => {
    const p = db.findById('packages', params.id);
    return p ? ok(packageView(p)) : notFound('الباقة');
  }),
  route('post', '/admin/packages', async ({ request }) => {
    const { fields: f, files } = await readForm(request);
    const fields = moneyFields(f, ['hourlyPrice', 'dailyPrice']);
    if (!String(f.name ?? '').trim()) fields.name = 'اكتب اسم الباقة.';
    else if (db.find('packages', (p) => p.name === f.name.trim())) fields.name = 'الاسم مستعمل.';
    let tools = [];
    try {
      tools = JSON.parse(f.tools ?? '[]');
    } catch {
      fields.toolIds = 'قائمة الأدوات غير صالحة.';
    }
    const ids = (Array.isArray(tools) ? tools : []).map((t) => Number(t.toolId));
    if (!ids.length) fields.toolIds = 'اختر أداة واحدة على الأقل.';
    else if (new Set(ids).size !== ids.length) fields.toolIds = 'أداة مكررة.';
    else if (ids.some((id) => !db.findById('tools', id))) fields.toolIds = 'أداة غير معروفة.';
    const bad = invalid(fields);
    if (bad) return bad;
    const image = files.image?.[0];
    const pkg = db.transaction(() => {
      const p = db.insert('packages', {
        name: f.name.trim(),
        description: f.description?.trim() || '',
        imageUrl: image ? fileUrl(image, 'packages') : null,
        hourlyPrice: int(f.hourlyPrice),
        dailyPrice: int(f.dailyPrice),
        isActive: true,
        createdAt: now(),
        updatedAt: now(),
      });
      tools.forEach((t) =>
        db.insert('packageTools', {
          packageId: p.id,
          toolId: Number(t.toolId),
          quantity: t.quantity ?? 1,
        }),
      );
      return p;
    });
    return ok(packageView(pkg), 201);
  }),
  route('patch', '/admin/packages/:id', async ({ request, params }) => {
    const p = db.findById('packages', params.id);
    if (!p) return notFound('الباقة');
    const { fields: f, files } = await readForm(request);
    const fields = moneyFields(f, ['hourlyPrice', 'dailyPrice'], { optional: true });
    if (f.name !== undefined && !f.name.trim()) fields.name = 'اكتب اسم الباقة.';
    const bad = invalid(fields);
    if (bad) return bad;
    const patch = { updatedAt: now() };
    if (f.name !== undefined) patch.name = f.name.trim();
    if (f.description !== undefined) patch.description = f.description.trim();
    if (f.hourlyPrice !== undefined) patch.hourlyPrice = int(f.hourlyPrice);
    if (f.dailyPrice !== undefined) patch.dailyPrice = int(f.dailyPrice);
    if (files.image?.[0]) patch.imageUrl = fileUrl(files.image[0], 'packages');
    return ok(packageView(db.update('packages', p.id, patch)));
  }),
  route('patch', '/admin/packages/:id/toggle-active', ({ params }) => {
    const p = db.findById('packages', params.id);
    if (!p) return notFound('الباقة');
    const u = db.update('packages', p.id, { isActive: !(p.isActive ?? true), updatedAt: now() });
    return ok({ id: u.id, isActive: u.isActive });
  }),
  route('post', '/admin/packages/:id/tools', async ({ request, params }) => {
    const p = db.findById('packages', params.id);
    if (!p) return notFound('الباقة');
    const b = await readJson(request);
    const toolId = Number(b.toolId);
    if (!db.findById('tools', toolId)) return fail(400, 'VALIDATION_ERROR', 'أداة غير معروفة.');
    const quantity = Number.isInteger(b.quantity) && b.quantity > 0 ? b.quantity : 1;
    const same = (pt) => pt.packageId === p.id && pt.toolId === toolId;
    if (db.find('packageTools', same)) db.updateWhere('packageTools', same, { quantity });
    else db.insert('packageTools', { packageId: p.id, toolId, quantity });
    return ok(packageView(p));
  }),
  route('delete', '/admin/packages/:id/tools/:toolId', ({ params }) => {
    const p = db.findById('packages', params.id);
    if (!p) return notFound('الباقة');
    const rows = db.filter('packageTools', (pt) => pt.packageId === p.id);
    if (!rows.some((pt) => String(pt.toolId) === params.toolId))
      return notFound('الأداة في الباقة');
    if (rows.length <= 1) return fail(400, 'INVALID_STATE', 'لا تُحذف آخر أداة في الباقة.');
    db.remove('packageTools', (pt) => pt.packageId === p.id && String(pt.toolId) === params.toolId);
    return ok(packageView(p));
  }),

  // ── Settings ──
  route('get', '/admin/settings', () => ok(db.table('settings').map(settingView))),
  route('get', '/admin/settings/:key', ({ params }) => {
    const s = db.find('settings', (x) => x.key === String(params.key).toUpperCase());
    return s ? ok(settingView(s)) : notFound('الإعداد');
  }),
  route('patch', '/admin/settings/:key', async ({ request, params, admin }) => {
    const key = String(params.key).toUpperCase();
    const s = db.find('settings', (x) => x.key === key);
    if (!s) return notFound('الإعداد');
    const { value } = await readJson(request);
    if (!Number.isInteger(value) || value < 0) {
      return fail(400, 'VALIDATION_ERROR', 'القيمة عدد صحيح من 0 فما فوق.', {
        value: 'غير صالحة.',
      });
    }
    if (key.endsWith('_PERCENT') || key.endsWith('_RATE')) {
      if (value > 100)
        return fail(400, 'VALIDATION_ERROR', 'النسبة من 0 إلى 100.', { value: 'غير صالحة.' });
    }
    db.updateWhere('settings', (x) => x.key === key, {
      value,
      updatedAt: now(),
      updatedByAdminId: admin.id,
    });
    return ok(settingView(db.find('settings', (x) => x.key === key)));
  }),
];
