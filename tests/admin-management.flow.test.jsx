import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { mockClock } from '@/mocks/devState';
import { createBooking } from '@/mocks/handlers/bookings';
import { adminService } from '@/services/admin.service';
import { renderApp, signInAs } from './renderApp';

/**
 * P7 acceptance criteria (CLAUDE.md §7, P7). Seed: the circular saw (tool 2, unit SAW-01) is
 * ليلى's (40 %); her earning #1 (120) is PENDING; LAD-01 (tool 3) is in maintenance with
 * KH-1001 on it.
 */
const ADMIN = '0900000000';
const HOUR = 3_600_000;

describe('P7-1: a package with an owner’s tool cannot be saved (C12)', () => {
  it('the picker disables owner tools', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/packages');
    await user.click(await screen.findByRole('button', { name: 'باقة جديدة' }));
    const dialog = await screen.findByRole('dialog');
    const saw = await within(dialog).findByRole('checkbox', { name: /منشار دائري/ });
    expect(saw.disabled).toBe(true);
    expect(within(dialog).getByRole('checkbox', { name: /مثقب/ }).disabled).toBe(false);
  });

  it('the server refuses it with PACKAGE_OWNER_TOOL', async () => {
    signInAs(ADMIN);
    await expect(
      adminService.createPackage({
        name: 'مخالفة',
        description: null,
        imageUrl: null,
        hourlyPrice: 20,
        dailyPrice: 300,
        toolIds: [1, 2],
      }),
    ).rejects.toMatchObject({ code: 'PACKAGE_OWNER_TOOL' });
  });

  it('a valid package is created and appears', async () => {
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
  });
});

describe('P7-2: MAINTENANCE shows the unit’s future bookings and cancels none (C38)', () => {
  it('lists the booking with its link, and it stays CONFIRMED', async () => {
    const start = new Date(mockClock.nowMs() + 3 * 24 * HOUR);
    start.setUTCHours(7, 0, 0, 0);
    const { booking } = createBooking(db.findById('users', 2), {
      items: [{ kind: 'TOOL', id: 5 }],
      rentalType: 'DAY',
      startTime: start.toISOString(),
      duration: 1,
      deliveryMethod: 'PICKUP',
      returnMethod: 'SELF',
      protectionSelected: false,
      technicianRequested: false,
    });
    signInAs(ADMIN);
    const { user } = renderApp('/admin/tools/5');
    await user.click(await screen.findByRole('button', { name: 'تعديل' }));
    const dialog = await screen.findByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('الحالة'), 'MAINTENANCE');
    expect(await within(dialog).findByText('الحجوزات القادمة على هذه القطعة')).toBeTruthy();
    expect(await within(dialog).findByRole('link', { name: booking.code })).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    await waitFor(() => expect(db.findById('toolUnits', 6).status).toBe('MAINTENANCE'));
    expect(db.findById('bookings', booking.id).status).toBe('CONFIRMED');
  });

  it('RENTED cannot be set by hand', async () => {
    signInAs(ADMIN);
    await expect(
      adminService.updateUnit(1, {
        code: 'DRL-01',
        status: 'RENTED',
        ownerId: null,
        ownerCommissionRate: null,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });

  it('a model’s units belong to the company or one owner (OQ-04)', async () => {
    signInAs(ADMIN);
    await expect(
      adminService.createUnit(1, {
        code: 'DRL-09',
        status: 'AVAILABLE',
        ownerId: 4,
        ownerCommissionRate: 30,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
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
    await expect(adminService.payoutEarnings([1])).rejects.toMatchObject({ code: 'ALREADY_PAID' });
  });
});

describe('P7-4: settings refuse 101 % and 27 (C65, C66)', () => {
  it('the server refuses both', async () => {
    signInAs(ADMIN);
    await expect(
      adminService.updateSettings({
        technicianCommissionRate: 101,
        pricePerKm: 500,
        minimumDeliveryFee: 3000,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(
      adminService.updateSettings({
        technicianCommissionRate: 60,
        pricePerKm: 27,
        minimumDeliveryFee: 3000,
      }),
    ).rejects.toMatchObject({
      code: 'AMOUNT_NOT_MULTIPLE_OF_5',
    });
  });

  it('the form shows both errors in place, then saves valid values', async () => {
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
    await waitFor(() => expect(db.find('settings', (s) => s.key === 'pricePerKm').value).toBe(600));
    expect(db.find('settings', (s) => s.key === 'technicianCommissionRate').value).toBe(55);
  });
});

describe('P7-5: no fields for the env values (C66)', () => {
  it('only the three settings are editable', async () => {
    signInAs(ADMIN);
    renderApp('/admin/settings');
    await screen.findByLabelText(/نسبة الفني/);
    expect(screen.getAllByRole('textbox').length + screen.getAllByRole('spinbutton').length).toBe(
      3,
    );
    expect(screen.queryByLabelText(/الفاصل|السماح|مهلة|المقر/)).toBeNull();
  });
});

describe('Tools, users and the ledger (P7.1, P7.6, P7.8)', () => {
  it('creates a tool that becomes bookable once it has a unit', async () => {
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
      [/رسم الحماية/, '25'],
    ]) {
      await user.type(within(dialog).getByLabelText(label), value);
    }
    await user.click(within(dialog).getByRole('button', { name: 'إنشاء الأداة' }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/admin\/tools\/\d+$/));
    const tool = db.find('tools', (t) => t.name === 'مقص حديد');
    expect(tool).toMatchObject({
      hourlyPrice: 10,
      dailyPrice: 150,
      technicianFee: 0,
      isActive: true,
    });

    await user.click(await screen.findByRole('button', { name: 'قطعة جديدة' }));
    const unitDialog = await screen.findByRole('dialog');
    await user.type(within(unitDialog).getByLabelText(/كود القطعة/), 'CUT-01');
    await user.click(within(unitDialog).getByRole('button', { name: 'حفظ' }));
    expect(await screen.findByText('CUT-01')).toBeTruthy();
  });

  it('a tool amount of 27 is refused (C66)', async () => {
    signInAs(ADMIN);
    const body = {
      name: 'x',
      description: null,
      categoryId: 1,
      hourlyPrice: 27,
      dailyPrice: 150,
      depositAmount: 500,
      protectionFee: 25,
      technicianFee: 0,
      safetyVideoUrl: null,
      isActive: true,
    };
    await expect(adminService.createTool(body)).rejects.toMatchObject({
      code: 'AMOUNT_NOT_MULTIPLE_OF_5',
    });
  });

  it('creates a technician account (G9) who can then sign in', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/users');
    await user.click(await screen.findByRole('button', { name: 'حساب جديد' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('radio', { name: /فني/ }));
    await user.type(within(dialog).getByLabelText(/^الاسم/), 'نزار');
    await user.type(within(dialog).getByLabelText(/رقم الموبايل/), '0988123456');
    await user.type(within(dialog).getByLabelText(/كلمة السر الأولى/), 'Nizar2026');
    await user.click(within(dialog).getByRole('button', { name: 'إنشاء الحساب' }));
    expect(await screen.findByRole('heading', { level: 1, name: /نزار/ })).toBeTruthy();
    expect(db.find('users', (u) => u.phone === '0988123456')).toMatchObject({ role: 'TECHNICIAN' });
  });

  it('shows the no-show counter (C40) and bans a user (C43)', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/users/3');
    expect(await screen.findByText('2')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'حظر الحساب' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'حظر' }));
    await waitFor(() => expect(db.findById('users', 3).isBanned).toBe(true));
    expect(await screen.findByRole('button', { name: 'رفع الحظر' })).toBeTruthy();
  });

  it('the ledger shows movements with booking and recipient (C21, OQ-29)', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/payments');
    expect(await screen.findAllByRole('link', { name: 'KH-1005' })).not.toHaveLength(0);
    await user.selectOptions(screen.getByLabelText('النوع'), 'DEPOSIT_REFUND');
    await waitFor(() => expect(screen.queryByRole('link', { name: 'KH-1005' })).toBeNull());
    expect(screen.getByRole('link', { name: 'KH-1007' })).toBeTruthy();
  });

  it('a category with tools cannot be deleted', async () => {
    signInAs(ADMIN);
    await expect(adminService.deleteCategory(1)).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });
});
