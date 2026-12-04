import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BRAND_TAGLINE, Logo } from './Logo';

describe('Logo (brand guide 1.1)', () => {
  it('renders the mark as an accessible image named «خان»', () => {
    render(<Logo variant="mark" />);
    expect(screen.getByRole('img', { name: 'خان' })).toBeTruthy();
  });

  it('shows the tagline only when the logo is at least 200 px wide (p. 4, p. 11)', () => {
    const { rerender } = render(<Logo width={199} withTagline />);
    expect(screen.queryByText(BRAND_TAGLINE)).toBeNull();
    rerender(<Logo width={200} withTagline />);
    expect(screen.getByText(BRAND_TAGLINE)).toBeTruthy();
  });

  it('never renders the full logo narrower than 96 px (p. 10)', () => {
    const { container } = render(<Logo width={40} />);
    expect(container.firstElementChild.style.width).toBe('96px');
  });

  it('uses teal by default, and only the colour passed when one is given (p. 5 pairs)', () => {
    const { container, rerender } = render(<Logo width={96} />);
    expect(container.firstElementChild.className).toMatch(/\btext-teal\b/);
    rerender(<Logo width={96} className="text-stone" />);
    expect(container.firstElementChild.className).not.toMatch(/\btext-teal\b/);
    expect(container.firstElementChild.className).toMatch(/\btext-stone\b/);
  });

  it('horizontal: one image named «خان», symbol and wordmark side by side, no tagline by default', () => {
    const { container } = render(<Logo variant="horizontal" />);
    expect(screen.getByRole('img', { name: 'خان' })).toBeTruthy();
    expect(container.firstElementChild.querySelectorAll('svg')).toHaveLength(2);
    expect(screen.queryByText(BRAND_TAGLINE)).toBeNull();
  });

  it('horizontal: the tagline sits under the name, as wide as it (approved lockup)', () => {
    const { container } = render(<Logo variant="horizontal" withTagline />);
    const text = container.querySelector('text');
    expect(text.textContent).toBe(BRAND_TAGLINE);
    expect(text.getAttribute('textLength')).toBe(
      container.querySelectorAll('svg svg')[1].getAttribute('width'),
    );
  });

  it('writes the tagline with the Arabic comma and the kasra', () => {
    expect(BRAND_TAGLINE).toBe('استأجر، استخدم، أعِد');
  });
});
