import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { currentPath, renderApp, signInAs } from './renderApp';

/** P6.2 bookings table and P7.5 categories, against the MSW handlers. */
const ADMIN = '0900000000';

describe('Admin bookings table (P6.2)', () => {
  it('lists bookings with the code, customer, status and cash due', async () => {
    signInAs(ADMIN);
    renderApp('/admin/bookings');
    const table = await screen.findByRole('table');
    expect(within(table).getByText('KH-1004')).toBeTruthy();
    expect(within(table).getAllByText('0977777777').length).toBeGreaterThan(0);
    expect(screen.getByText(/حجزاً$/)).toBeTruthy();
  });

  it('the status filter lives in the URL and narrows the rows', async () => {
    signInAs(ADMIN);
    const { user, router } = renderApp('/admin/bookings');
    await screen.findByRole('table');
    await user.selectOptions(screen.getByLabelText('الحالة'), 'RETURNED');
    await waitFor(() => expect(currentPath(router)).toBe('/admin/bookings?status=RETURNED'));
    await waitFor(() => expect(screen.queryByText('KH-1004')).toBeNull());
    expect(screen.getByText('KH-1007')).toBeTruthy();
  });

  it('a URL filter is restored on load, and «مسح الفلاتر» clears it', async () => {
    signInAs(ADMIN);
    const { user, router } = renderApp('/admin/bookings?search=KH-1006');
    expect(await screen.findByText('KH-1006')).toBeTruthy();
    expect(screen.getByLabelText('رمز الحجز أو هاتف الزبون').value).toBe('KH-1006');
    expect(screen.queryByText('KH-1004')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'مسح الفلاتر' }));
    await waitFor(() => expect(currentPath(router)).toBe('/admin/bookings'));
    expect(await screen.findByText('KH-1004')).toBeTruthy();
  });

  it('no match shows the empty state with a hint to change the filters', async () => {
    signInAs(ADMIN);
    renderApp('/admin/bookings?search=0999999999');
    expect(await screen.findByText('لا حجوزات مطابقة')).toBeTruthy();
    expect(screen.getByText('غيّر الفلاتر أو امسحها.')).toBeTruthy();
  });

  it('a row links to the booking page', async () => {
    signInAs(ADMIN);
    const { user, router } = renderApp('/admin/bookings?search=KH-1004');
    await user.click(await screen.findByRole('link', { name: 'KH-1004' }));
    await waitFor(() => expect(currentPath(router)).toMatch(/^\/admin\/bookings\/\d+$/));
  });
});

describe('Admin categories (P7.5)', () => {
  it('lists the categories with their tool counts', async () => {
    signInAs(ADMIN);
    renderApp('/admin/categories');
    const table = await screen.findByRole('table', { name: 'الأقسام' });
    expect(within(table).getByText('أدوات كهربائية')).toBeTruthy();
    expect(within(table).getByText('سلالم')).toBeTruthy();
  });

  it('creates a category, and a duplicate name is refused in the dialog', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/categories');
    await screen.findByRole('table', { name: 'الأقسام' });

    await user.click(screen.getByRole('button', { name: 'قسم جديد' }));
    let dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/الاسم/), 'دهان');
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('دهان')).toBeTruthy();
    expect(db.find('categories', (c) => c.name === 'دهان')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'قسم جديد' }));
    dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/الاسم/), 'سلالم');
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    const nameField = within(dialog).getByLabelText(/الاسم/);
    await waitFor(() => expect(nameField.getAttribute('aria-invalid')).toBe('true'));
  });

  it('edits a category name', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/categories');
    const row = (await screen.findByText('تنظيف')).closest('tr');
    await user.click(within(row).getByRole('button', { name: 'تعديل' }));
    const dialog = await screen.findByRole('dialog', { name: 'تعديل تنظيف' });
    const name = within(dialog).getByLabelText(/الاسم/);
    await user.clear(name);
    await user.type(name, 'تنظيف وتعقيم');
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    expect(await screen.findByText('تنظيف وتعقيم')).toBeTruthy();
  });

  it('a category with tools cannot be deleted: the reason shows in the dialog', async () => {
    signInAs(ADMIN);
    const { user } = renderApp('/admin/categories');
    await screen.findByRole('table', { name: 'الأقسام' });
    await user.click(screen.getByRole('button', { name: 'حذف سلالم' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'حذف' }));
    expect(await within(dialog).findByText(/في القسم أدوات/)).toBeTruthy();
    expect(db.find('categories', (c) => c.name === 'سلالم')).toBeTruthy();
  });

  it('an empty category is deleted', async () => {
    db.insert('categories', { id: 50, name: 'حدائق', description: null });
    signInAs(ADMIN);
    const { user } = renderApp('/admin/categories');
    await user.click(await screen.findByRole('button', { name: 'حذف حدائق' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'حذف' }));
    await waitFor(() => expect(screen.queryByText('حدائق')).toBeNull());
    expect(db.findById('categories', 50)).toBeFalsy();
  });
});
