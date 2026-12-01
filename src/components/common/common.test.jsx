import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '../../../tests/renderWithProviders';
import { MoneyInput } from './MoneyInput';
import { StatusBadge } from './StatusBadge';
import { PriceDisplay } from './PriceDisplay';
import { PriceBreakdown } from './PriceBreakdown';

function MoneyHarness({ initial = null }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <MoneyInput label="سعر اليوم" value={value} onChange={setValue} />
      <output data-testid="value">{value === null ? 'null' : String(value)}</output>
    </>
  );
}

describe('MoneyInput (C32)', () => {
  it('rejects 27 with an accessible error', async () => {
    const { user } = renderWithProviders(<MoneyHarness />);
    const input = screen.getByLabelText(/سعر اليوم/);
    await user.type(input, '27');
    await user.tab();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const error = screen.getByRole('alert');
    expect(error.textContent).toBe('يجب أن يكون المبلغ من مضاعفات 5.');
    expect(input.getAttribute('aria-describedby')).toContain(error.id);
  });

  it('accepts 25', async () => {
    const { user } = renderWithProviders(<MoneyHarness />);
    const input = screen.getByLabelText(/سعر اليوم/);
    await user.type(input, '25');
    await user.tab();
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByTestId('value').textContent).toBe('25');
  });

  it('accepts Arabic-Indic digits and shows thousands separators when blurred', async () => {
    const { user } = renderWithProviders(<MoneyHarness />);
    const input = screen.getByLabelText(/سعر اليوم/);
    await user.type(input, '٣٠٠٠');
    expect(screen.getByTestId('value').textContent).toBe('3000');
    await user.tab();
    expect(input.value).toBe('3,000');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('rejects non-numeric and empty required input', async () => {
    const { user } = renderWithProviders(<MoneyHarness />);
    const input = screen.getByLabelText(/سعر اليوم/);
    await user.type(input, '1.5');
    await user.tab();
    expect(screen.getByRole('alert').textContent).toBeTruthy();
    await user.clear(input);
    await user.tab();
    expect(screen.getByRole('alert').textContent).toBe('أدخل المبلغ.');
  });

  it('lets the form error override', () => {
    renderWithProviders(
      <MoneyInput label="الوديعة" value={25} onChange={() => {}} error="خطأ من الخادم" />,
    );
    expect(screen.getByRole('alert').textContent).toBe('خطأ من الخادم');
  });
});

describe('StatusBadge (§4.3)', () => {
  it('always shows the Arabic word', () => {
    renderWithProviders(<StatusBadge domain="booking" value="CONFIRMED" />);
    const badge = screen.getByText('مؤكَّد');
    expect(badge.className).toContain('bg-orange');
    expect(badge.className).toContain('text-ink');
  });

  it('uses the neutral tone for states without a brand colour (OQ-14)', () => {
    renderWithProviders(<StatusBadge domain="damage" value="MINOR" />);
    expect(screen.getByText('ضرر بسيط').className).toContain('border-stone-line');
  });
});

describe('PriceDisplay', () => {
  it('shows the amount as given', () => {
    renderWithProviders(<PriceDisplay amount={240} unit="/ اليوم" />);
    expect(screen.getByText('240 ل.س')).toBeTruthy();
    expect(screen.getByText('/ اليوم')).toBeTruthy();
  });
});

describe('PriceBreakdown (R3, P4.4)', () => {
  const props = {
    title: 'تفاصيل السعر',
    sections: [
      { id: 'rent', title: 'الإيجار', lines: [{ id: 'a', label: 'مثقب', amount: 480 }] },
      {
        id: 'deposits',
        title: 'الودائع',
        lines: [{ id: 'd', label: 'وديعة المثقب', amount: 1000 }],
      },
      { id: 'empty', title: 'قسم فارغ', lines: [] },
    ],
    // Deliberately NOT the sum of the lines: the component must show the server's numbers.
    total: { label: 'الإجمالي', amount: 9999 },
    payable: { label: 'المبلغ المطلوب نقداً عند التسليم', amount: 1475 },
  };

  it('renders every server line and the server totals verbatim, without summing', () => {
    renderWithProviders(<PriceBreakdown {...props} />);
    const region = screen.getByRole('region', { name: 'تفاصيل السعر' });
    expect(within(region).getByText('480 ل.س')).toBeTruthy();
    expect(within(region).getByText('1,000 ل.س')).toBeTruthy();
    expect(within(region).getByText('9,999 ل.س')).toBeTruthy();
    expect(within(region).getByText('1,475 ل.س')).toBeTruthy();
    expect(within(region).queryByText('1,480 ل.س')).toBeNull();
    expect(within(region).queryByText('قسم فارغ')).toBeNull();
  });

  it('marks stale numbers as busy while a new quote loads (P4.5)', () => {
    renderWithProviders(<PriceBreakdown {...props} stale />);
    expect(screen.getByRole('region', { name: 'تفاصيل السعر' }).getAttribute('aria-busy')).toBe(
      'true',
    );
  });

  it('shows a new kind of server line without code changes (§2.4)', () => {
    renderWithProviders(
      <PriceBreakdown
        sections={[{ id: 's', lines: [{ id: 'disc', label: 'حسم مدة طويلة', amount: -50 }] }]}
      />,
    );
    expect(screen.getByText('حسم مدة طويلة')).toBeTruthy();
    expect(screen.getByText('-50 ل.س')).toBeTruthy();
  });
});
