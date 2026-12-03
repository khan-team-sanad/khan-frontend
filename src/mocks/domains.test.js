import { describe, expect, it } from 'vitest';
import { handlers } from './handlers';
import { MOCK_DOMAINS, domainOf, selectHandlers } from './domains';

const pathOf = (h) => String(h.info.path);

describe('mock domains (P10.3)', () => {
  it('assigns every mock handler to exactly one known domain', () => {
    const orphans = handlers.map(pathOf).filter((p) => domainOf(p) === null);
    expect(orphans).toEqual([]);
  });

  it('maps paths to their domain', () => {
    expect(domainOf('/api/v1/users/me')).toBe('auth');
    expect(domainOf('/api/v1/auth/login')).toBe('auth');
    expect(domainOf('/api/v1/tools/:id')).toBe('catalog');
    expect(domainOf('/api/v1/config/public')).toBe('config');
    expect(domainOf('/api/v1/bookings/:id/cancel')).toBe('bookings');
    expect(domainOf('/api/v1/admin/bookings/:id')).toBe('operations');
    expect(domainOf('/api/v1/admin/tools/:id')).toBe('admin');
    expect(domainOf('/api/v1/admin/tool-units/:id')).toBe('admin');
    expect(domainOf('/api/v1/payments/summary')).toBe('operations');
    expect(domainOf('/api/v1/media')).toBe(null);
    expect(domainOf('/api/v1/technician-requests/open')).toBe('technician');
    expect(domainOf('/api/v1/owner-earnings/my')).toBe('owner');
    expect(domainOf('/api/v1/toolsets')).toBeNull();
  });

  it('keeps all handlers when no domain list is given', () => {
    expect(selectHandlers(handlers, null)).toBe(handlers);
  });

  it('keeps only the listed domains, so the rest pass through to the backend', () => {
    const kept = selectHandlers(handlers, ['bookings', 'owner']).map(pathOf);
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.every((p) => ['bookings', 'owner'].includes(domainOf(p)))).toBe(true);
    expect(kept.some((p) => p.includes('/auth/'))).toBe(false);
  });

  it('covers every domain with at least one handler', () => {
    for (const domain of Object.keys(MOCK_DOMAINS)) {
      expect(selectHandlers(handlers, [domain]).length, domain).toBeGreaterThan(0);
    }
  });

  it('fails loudly on an unknown domain name', () => {
    expect(() => selectHandlers(handlers, ['cart'])).toThrow(/unknown domain\(s\) cart/);
  });
});
