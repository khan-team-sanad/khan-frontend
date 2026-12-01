import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../../../tests/renderWithProviders';
import { Button } from './Button';
import { Modal } from './Modal';
import { Tabs } from './Tabs';
import { Input } from './Input';
import { Switch } from './Switch';
import { Pagination, pageWindow } from './Pagination';
import { ErrorState } from './ErrorState';
import { DateTimePicker } from './DateTimePicker';

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>افتح</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="تأكيد"
        footer={<Button variant="quiet">تراجع</Button>}
      >
        <p>محتوى</p>
      </Modal>
    </>
  );
}

describe('Button', () => {
  it('uses ink text on orange for primary (§4.2)', () => {
    renderWithProviders(<Button>احجز</Button>);
    const button = screen.getByRole('button', { name: 'احجز' });
    expect(button.className).toContain('bg-orange');
    expect(button.className).toContain('text-ink');
    expect(button.className).not.toContain('text-white');
  });

  it('is disabled and busy while loading', () => {
    renderWithProviders(<Button loading>حفظ</Button>);
    const button = screen.getByRole('button', { name: 'حفظ' });
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });
});

describe('Modal (§5.6)', () => {
  it('moves focus inside, traps Tab, closes with Esc and restores focus', async () => {
    const { user } = renderWithProviders(<ModalHarness />);
    const opener = screen.getByRole('button', { name: 'افتح' });
    await user.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'تأكيد' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.tab();
    await user.tab();
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard('{Escape}');
    // The dialog stays mounted for its exit animation; focus returns immediately.
    expect(document.activeElement).toBe(opener);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('Tabs', () => {
  it('moves with arrow keys in reading direction (RTL: ArrowLeft = next)', async () => {
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <Tabs
        label="حجوزاتي"
        value="current"
        onChange={onChange}
        tabs={[
          { value: 'current', label: 'الحالية' },
          { value: 'past', label: 'السابقة' },
        ]}
      >
        x
      </Tabs>,
    );
    screen.getByRole('tab', { name: 'الحالية' }).focus();
    await user.keyboard('{ArrowLeft}');
    expect(onChange).toHaveBeenCalledWith('past');
    expect(screen.getByRole('tab', { name: 'الحالية' }).getAttribute('aria-selected')).toBe('true');
  });
});

describe('form fields', () => {
  it('links label, hint and error (§5.6)', () => {
    renderWithProviders(<Input label="رقم الموبايل" hint="يبدأ بـ 09" error="الرقم غير صحيح" />);
    const input = screen.getByLabelText('رقم الموبايل');
    const describedBy = input.getAttribute('aria-describedby').split(' ');
    expect(describedBy).toHaveLength(2);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('الرقم غير صحيح');
  });

  it('Switch exposes role and state', async () => {
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <Switch label="أضف فني" checked={false} onChange={onChange} />,
    );
    const sw = screen.getByRole('switch', { name: 'أضف فني' });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    await user.click(sw);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('DateTimePicker emits ISO in Damascus time', async () => {
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <DateTimePicker label="موعد البداية" value={null} onChange={onChange} />,
    );
    await user.type(screen.getByLabelText('التاريخ'), '2026-12-01');
    await user.type(screen.getByLabelText('الوقت (بتوقيت دمشق)'), '10:00');
    expect(onChange).toHaveBeenLastCalledWith('2026-12-01T10:00:00+03:00');
  });
});

describe('Pagination', () => {
  it('builds a compact page window', () => {
    expect(pageWindow(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(6, 12)).toEqual([1, null, 5, 6, 7, null, 12]);
  });

  it('marks the current page and disables the edges', () => {
    renderWithProviders(<Pagination page={1} pageCount={3} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'الصفحة 1' }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(screen.getByRole('button', { name: 'الصفحة السابقة' }).disabled).toBe(true);
  });
});

describe('ErrorState (R8)', () => {
  it('offers retry', async () => {
    const onRetry = vi.fn();
    const { user } = renderWithProviders(
      <ErrorState error={{ message: 'تعذّر الاتصال' }} onRetry={onRetry} />,
    );
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }));
    expect(onRetry).toHaveBeenCalled();
  });
});
