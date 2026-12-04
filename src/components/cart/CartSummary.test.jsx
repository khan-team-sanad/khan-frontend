import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CartSummary } from './CartSummary';

const summary = { perDay: 300, perHour: 100, depositTotal: 1000, deliveryTotal: 0 };

describe('CartSummary rent lines', () => {
  it('shows both rates before the customer chooses (the cart page)', () => {
    render(<CartSummary summary={summary} />);
    expect(screen.getByText('الإيجار لليوم')).toBeTruthy();
    expect(screen.getByText('الإيجار للساعة')).toBeTruthy();
  });

  it('shows only the chosen rate once hourly or daily is picked', () => {
    const { rerender } = render(<CartSummary summary={summary} rentalType="HOUR" />);
    expect(screen.getByText('الإيجار للساعة')).toBeTruthy();
    expect(screen.queryByText('الإيجار لليوم')).toBeNull();
    rerender(<CartSummary summary={summary} rentalType="DAY" />);
    expect(screen.getByText('الإيجار لليوم')).toBeTruthy();
    expect(screen.queryByText('الإيجار للساعة')).toBeNull();
  });

  it('hides the rates where the page already shows the chosen one (review)', () => {
    render(<CartSummary summary={summary} rentalType="HOUR" showRates={false} />);
    expect(screen.queryByText('الإيجار للساعة')).toBeNull();
    expect(screen.queryByText('الإيجار لليوم')).toBeNull();
    expect(screen.getByText('الودائع (تُسترد عند الإرجاع السليم)')).toBeTruthy();
  });
});
