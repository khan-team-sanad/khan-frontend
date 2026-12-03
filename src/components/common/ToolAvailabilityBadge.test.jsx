import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ToolAvailabilityBadge, availableAtText } from './ToolAvailabilityBadge';

// 12:00 Damascus (UTC+3) on 1 December 2026.
const NOW = Date.UTC(2026, 11, 1, 9, 0);

describe('availableAtText (OQ-37)', () => {
  it('shows only the time when the tool frees up today (Damascus)', () => {
    expect(availableAtText('2026-12-01T13:00:00Z', NOW)).toMatch(/^تتوفر الساعة 4:00/);
  });

  it('shows the day and month when it frees up on another day', () => {
    expect(availableAtText('2026-12-03T07:00:00Z', NOW)).toBe('تتوفر 3 كانون الأول');
  });

  it('uses the Damascus day, not UTC (22:30Z is already the next day there)', () => {
    expect(availableAtText('2026-12-01T22:30:00Z', NOW)).toBe('تتوفر 2 كانون الأول');
  });

  it('returns nothing without a time', () => {
    expect(availableAtText(null, NOW)).toBeNull();
  });
});

describe('ToolAvailabilityBadge', () => {
  it.each([
    ['AVAILABLE', 'متاحة الآن'],
    ['UNAVAILABLE', 'غير متاحة'],
    ['RENTED', 'مؤجَّرة'],
  ])('%s shows the word «%s» (§4.2: never colour alone)', (status, word) => {
    render(<ToolAvailabilityBadge availability={{ status, availableAt: null }} />);
    expect(screen.getByText(word)).toBeTruthy();
  });

  it('adds when a rented tool frees up', () => {
    render(
      <ToolAvailabilityBadge
        availability={{ status: 'RENTED', availableAt: '2030-01-05T07:00:00Z' }}
      />,
    );
    expect(screen.getByText(/^مؤجَّرة · تتوفر 5 كانون الثاني$/)).toBeTruthy();
  });

  it('renders nothing when the server sends no status', () => {
    const { container } = render(<ToolAvailabilityBadge availability={null} />);
    expect(container.firstChild).toBeNull();
  });
});
