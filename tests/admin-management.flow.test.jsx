import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { adminService } from '@/services/admin.service';
import { renderApp, signInAs } from './renderApp';

/**
 * P7 acceptance criteria on the backend's contract (khan-api collection, P10). The mock
 * server follows that contract. Seed: the circular saw (tool 2, unit SAW-01) is ليلى's
 * (40 %); her earning #1 (120) is PENDING; package 1 = drill + screwdriver (tools 1, 5).
 * Changed by the contract: no package refusal for owner tools (the backend books packages
 * on company units), no unit status change by hand (OQ-45), no server check of multiples
 * of 5 (MoneyInput keeps it in the form).
 */
const ADMIN = '0900000000';
const png = (name = 'tool.png') => new File(['png'], name, { type: 'image/png' });

describe('P7-1: packages (C11, C12)', () => {
  it('a valid package is created with its tools and appears', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/packages');
    await user.click(await screen.findByRole('button', { name: 'باقة جديدة' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/اسم الباقة/), 'سلالم مزدوجة');
    await user.type(within(dialog).getByLabelText(/سعر الساعة/), '15');
    await user.type(within(dialog).getByLabelText(/سعر اليوم/), '200');
    await user.click(await within(dialog).findByRole('checkbox', { name: /^سلم$/ }));
    await user.click(within(dialog).getByRole('checkbox', { name: /سلم مزدوج/ }));
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    expect(await screen.findByRole('heading', { name: 'سلالم مزدوجة' })).toBeTruthy();
    const pkg = db.find('packages', (p) => p.name === 'سلالم مزدوجة');
    expect(db.filter('packageTools', (pt) => pt.packageId === pkg.id)).toHaveLength(2);
  });

  it('editing the tools sends only the changes, additions first', async () => {
    signInAs(ADMIN);
    await adminService.savePackage({
      id: 1,
      body: {
        name: 'تركيب رفوف',
        description: null,
        hourlyPrice: 20,
        dailyPrice: 300,
        tools: [
          { toolId: 1, quantity: 1 },
          { toolId: 6, quantity: 1 },
        ],
      },
      previousTools: [
        { toolId: 1, quantity: 1 },
        { toolId: 5, quantity: 1 },
      ],
    });
    const ids = db
      .filter('packageTools', (pt) => pt.packageId === 1)
      .map((pt) => pt.toolId)
      .sort();
    expect(ids).toEqual([1, 6]);
  });

  it('the admin sets how many copies of a tool the package holds', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/packages');
    await user.click(await screen.findByRole('button', { name: 'باقة جديدة' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/اسم الباقة/), 'سلمان');
    await user.type(within(dialog).getByLabelText(/سعر الساعة/), '15');
    await user.type(within(dialog).getByLabelText(/سعر اليوم/), '200');
    await user.click(await within(dialog).findByRole('checkbox', { name: /^سلم$/ }));
    const qty = within(dialog).getByLabelText('الكمية');
    await user.clear(qty);
    await user.type(qty, '2');
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    expect(await screen.findByRole('heading', { name: 'سلمان' })).toBeTruthy();
    const pkg = db.find('packages', (p) => p.name === 'سلمان');
    expect(db.filter('packageTools', (pt) => pt.packageId === pkg.id)).toEqual([
      expect.objectContaining({ quantity: 2 }),
    ]);
  });

  it('an empty quantity blocks saving with a message', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/packages');
    await user.click(await screen.findByRole('button', { name: 'باقة جديدة' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(await within(dialog).findByRole('checkbox', { name: /^سلم$/ }));
    await user.clear(within(dialog).getByLabelText('الكمية'));
    expect(within(dialog).getByText('الكمية عدد صحيح من 1 فأكثر.')).toBeTruthy();
  });

  it('changing only a quantity re-sends that tool with its new quantity', async () => {
    signInAs(ADMIN);
    await adminService.savePackage({
      id: 1,
      body: {
        name: 'تركيب رفوف',
        description: null,
        hourlyPrice: 20,
        dailyPrice: 300,
        tools: [
          { toolId: 1, quantity: 2 },
          { toolId: 5, quantity: 1 },
        ],
      },
      previousTools: [
        { toolId: 1, quantity: 1 },
        { toolId: 5, quantity: 1 },
      ],
    });
    const rows = db.filter('packageTools', (pt) => pt.packageId === 1);
    expect(rows).toHaveLength(2);
    expect(rows.find((pt) => pt.toolId === 1).quantity).toBe(2);
  });

  it('a tool never booked is deleted after confirmation (live DELETE, OQ-57)', async () => {
    const booked = new Set(db.table('bookingItems').map((bi) => bi.toolId));
    const tool = db.table('tools').find((t) => !booked.has(t.id));
    signInAs(ADMIN);
    const { user } = renderApp('/admin/tools');
    await user.click(await screen.findByRole('button', { name: `حذف ${tool.name}` }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /حذف نهائي/ }));
    await waitFor(() => expect(db.findById('tools', tool.id)).toBeFalsy());
    expect(db.filter('toolUnits', (u) => u.toolId === tool.id)).toHaveLength(0);
  });

  it('a booked tool is refused and the server message shows', async () => {
    const tool = db.findById('tools', db.table('bookingItems')[0].toolId);
    signInAs(ADMIN);
    const { user } = renderApp('/admin/tools');
    await user.click(await screen.findByRole('button', { name: `حذف ${tool.name}` }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /حذف نهائي/ }));
    expect(await within(dialog).findByText(/لا يمكن حذف أداة لها حجوزات/)).toBeTruthy();
    expect(db.findById('tools', tool.id)).toBeTruthy();
  });

  it('a package is hidden and shown instead of deleted', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/packages');
    const card = (await screen.findByRole('heading', { name: 'تركيب رفوف' })).closest('li');
    await user.click(within(card).getByRole('button', { name: 'إخفاء' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'إخفاء' }),
    );
    await waitFor(() => expect(db.findById('packages', 1).isActive).toBe(false));
    expect(await within(card).findByText('مخفية')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /حذف/ })).toBeNull();
  });
});

describe('P7-2: units (C2, C25, C65, OQ-45)', () => {
  it('a unit’s status changes on its own endpoint (C38, C98); its code can change', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/tools/5');
    await user.click(await screen.findByRole('button', { name: 'تعديل' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('option', { name: 'مؤجَّرة' })).toBeNull();
    await user.selectOptions(within(dialog).getByLabelText('تغيير الحالة'), 'MAINTENANCE');
    await user.click(within(dialog).getByRole('button', { name: 'تطبيق' }));
    await waitFor(() => expect(db.findById('toolUnits', 6).status).toBe('MAINTENANCE'));
    const code = within(dialog).getByLabelText(/كود القطعة/);
    await user.clear(code);
    await user.type(code, 'SCR-09');
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    await waitFor(() => expect(db.findById('toolUnits', 6).code).toBe('SCR-09'));
  });

  it('a RENTED unit cannot be edited', async () => {
    signInAs(ADMIN);
    await expect(adminService.updateUnit(10, { code: 'VAC-99' })).rejects.toMatchObject({
      status: 400,
    });
  });

  it('an owner’s unit needs a 0–100 percentage', async () => {
    signInAs(ADMIN);
    await expect(
      adminService.createUnit(1, { code: 'DRL-09', ownerId: 4, ownerCommissionRate: 130 }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const unit = await adminService.createUnit(1, {
      code: 'DRL-09',
      ownerId: 4,
      ownerCommissionRate: 30,
    });
    expect(unit).toMatchObject({ code: 'DRL-09', ownerId: 4, ownerCommissionRate: 30 });
  });
});

describe('P7-3: paying out earnings twice is impossible (C59)', () => {
  it('pays the selected PENDING earning once', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/owner-earnings');
    await user.click(await screen.findByRole('checkbox', { name: 'تحديد ربح KH-1007' }));
    await user.click(screen.getByRole('button', { name: 'صرف المحدد' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'سلّمت المبلغ للمالك' }));
    await waitFor(() => expect(db.findById('ownerEarnings', 1).status).toBe('PAID'));
    const payout = db.find('payments', (p) => p.type === 'OWNER_PAYOUT');
    expect(payout).toMatchObject({ amount: 120, recipientUserId: 4, bookingId: null }); // OQ-29
    expect((await screen.findAllByText('مدفوع')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('checkbox', { name: 'تحديد ربح KH-1007' })).toBeNull();
    await expect(adminService.payOwner({ ownerId: 4, earningIds: [1] })).rejects.toMatchObject({
      status: 409,
    });
  });
});

describe('P7-4: settings refuse 101 % and 27 (C65, C66)', () => {
  it('the server refuses a percentage above 100', async () => {
    signInAs(ADMIN);
    await expect(
      adminService.updateSettings(
        { technicianCommissionRate: 101 },
        { technicianCommissionRate: 60 },
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('the form shows both errors in place, then saves each changed key', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/settings');
    const rate = await screen.findByLabelText(/نسبة الفني/);
    await user.clear(rate);
    await user.type(rate, '101');
    await user.click(screen.getByRole('button', { name: 'حفظ الإعدادات' }));
    expect(await screen.findByText('نسبة صحيحة من 0 إلى 100.')).toBeTruthy();

    await user.clear(rate);
    await user.type(rate, '55');
    const km = screen.getByLabelText(/سعر الكيلومتر/);
    await user.clear(km);
    await user.type(km, '27');
    await user.tab();
    expect(await screen.findByText('يجب أن يكون المبلغ من مضاعفات 5.')).toBeTruthy();
    await user.clear(km);
    await user.type(km, '600');
    await user.click(screen.getByRole('button', { name: 'حفظ الإعدادات' }));
    const value = (key) => db.find('settings', (s) => s.key === key).value;
    await waitFor(() => expect(value('PRICE_PER_KM')).toBe(600));
    expect(value('TECHNICIAN_COMMISSION_PERCENT')).toBe(55);
    expect(value('PROTECTION_FEE_PERCENT')).toBe(10);
  });
});

describe('P7-5: no fields for the env values (C66)', () => {
  it('only the four backend settings are editable', async () => {
    signInAs(ADMIN);
    renderApp('/admin/settings');
    await screen.findByLabelText(/نسبة الفني/);
    expect(screen.getByLabelText(/رسم الحماية/)).toBeTruthy();
    expect(screen.getAllByRole('textbox').length + screen.getAllByRole('spinbutton').length).toBe(
      4,
    );
    expect(screen.queryByLabelText(/الفاصل|السماح|مهلة|المقر/)).toBeNull();
  });
});

describe('Tools, images, users (P7.1, P7.6)', () => {
  it('creates a tool with its main image and first units in one step', async () => {
    signInAs(ADMIN);
    const { user, router } = renderApp('/admin/tools');
    await user.click(await screen.findByRole('button', { name: 'أداة جديدة' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/اسم الأداة/), 'مقص حديد');
    await user.selectOptions(within(dialog).getByLabelText(/القسم/), '1');
    for (const [label, value] of [
      [/سعر الساعة/, '10'],
      [/سعر اليوم/, '150'],
      [/الوديعة/, '500'],
    ]) {
      await user.type(within(dialog).getByLabelText(label), value);
    }
    // Both are required to create a tool on the backend.
    await user.click(within(dialog).getByRole('button', { name: 'إنشاء الأداة' }));
    expect(await within(dialog).findByText('اختر الصورة الأساسية.')).toBeTruthy();
    expect(within(dialog).getByText('اكتب كود قطعة واحدة على الأقل.')).toBeTruthy();

    await user.upload(within(dialog).getByLabelText(/الصورة الأساسية/), png());
    await user.type(within(dialog).getByLabelText(/أكواد القطع/), 'CUT-01{enter}CUT-02');
    await user.click(within(dialog).getByRole('button', { name: 'إنشاء الأداة' }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/admin\/tools\/\d+$/));

    const tool = db.find('tools', (t) => t.name === 'مقص حديد');
    expect(tool).toMatchObject({
      hourlyPrice: 10,
      dailyPrice: 150,
      technicianFee: 0,
      isActive: true,
    });
    expect(db.filter('toolUnits', (u) => u.toolId === tool.id).map((u) => u.code)).toEqual([
      'CUT-01',
      'CUT-02',
    ]);
    expect(db.filter('toolImages', (i) => i.toolId === tool.id && i.isPrimary)).toHaveLength(1);
    expect(await screen.findByText('CUT-02')).toBeTruthy();
  });

  it('adds images; the primary one has no delete button', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/tools/1');
    const before = db.filter('toolImages', (i) => i.toolId === 1).length;
    await user.upload(await screen.findByLabelText('إضافة صور للأداة'), [
      png('a.png'),
      png('b.png'),
    ]);
    await waitFor(() =>
      expect(db.filter('toolImages', (i) => i.toolId === 1)).toHaveLength(before + 2),
    );
    const primary = (await screen.findByText('الأساسية')).closest('li');
    expect(within(primary).queryByRole('button', { name: 'حذف الصورة' })).toBeNull();
  });

  it('creates a technician account with first and last name (G9)', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/users');
    await user.click(await screen.findByRole('button', { name: 'إضافة فني' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('radio', { name: /فني/ })).toHaveProperty('checked', true);
    await user.type(within(dialog).getByLabelText(/الاسم الأول/), 'نزار');
    await user.type(within(dialog).getByLabelText(/اسم العائلة/), 'الحمصي');
    await user.type(within(dialog).getByLabelText(/رقم الموبايل/), '0988123456');
    await user.type(within(dialog).getByLabelText(/كلمة السر الأولى/), 'Nizar2026');
    await user.click(within(dialog).getByRole('button', { name: 'إنشاء الحساب' }));
    expect(await screen.findByRole('heading', { level: 1, name: /نزار الحمصي/ })).toBeTruthy();
    expect(db.find('users', (u) => u.phone === '0988123456')).toMatchObject({ role: 'TECHNICIAN' });
  });

  it('bans a user (C43) and lifts the ban', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/users/3');
    await user.click(await screen.findByRole('button', { name: 'حظر الحساب' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'حظر' }),
    );
    await waitFor(() => expect(db.findById('users', 3).isBanned).toBe(true));
    await user.click(await screen.findByRole('button', { name: 'رفع الحظر' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'رفع الحظر' }),
    );
    await waitFor(() => expect(db.findById('users', 3).isBanned).toBe(false));
  });

  it('the ledger shows movements with booking and recipient (C21, OQ-29)', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/payments');
    expect(await screen.findAllByRole('link', { name: 'KH-1005' })).not.toHaveLength(0);
    await user.selectOptions(screen.getByLabelText('النوع'), 'DEPOSIT_REFUND');
    await waitFor(() => expect(screen.queryByRole('link', { name: 'KH-1005' })).toBeNull());
    expect(screen.getByRole('link', { name: 'KH-1007' })).toBeTruthy();
  });

  it('a category with tools cannot be deleted (409)', async () => {
    signInAs(ADMIN);
    await expect(adminService.deleteCategory(1)).rejects.toMatchObject({ status: 409 });
  });
});

describe('P7-10: safety QR card (G5, C86)', () => {
  it('shows the printable QR for a tool with a video', async () => {
    signInAs(ADMIN);
    renderApp('/admin/tools/1');
    expect(await screen.findByRole('img', { name: /رمز QR لفيديو الاستخدام الآمن/ })).toBeTruthy();
  });

  it('asks for the video first, instead of an error, for a tool without one', async () => {
    signInAs(ADMIN);
    renderApp('/admin/tools/2');
    expect(await screen.findByText('لا يوجد فيديو بعد')).toBeTruthy();
    expect(screen.queryByText('تعذّر تحميل رمز QR')).toBeNull();
  });
});
