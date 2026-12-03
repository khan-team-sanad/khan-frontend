import { describe, expect, it } from 'vitest';
import cartSample from '../../../docs/reports/samples/cart-sample.json';
import { ApiError } from '../errors';
import {
  cartConflictFromError,
  fromBackendRentalType,
  mapAddToCart,
  mapCart,
  toBackendRentalType,
} from './cart';

const cart = cartSample.data;

describe('cart mappers (R2, khan-api Full)', () => {
  it('maps the real cart: lines, hold and the server summary as-is (R3)', () => {
    const c = mapCart(cart);
    expect(c).toMatchObject({ id: 1, expiresAt: '2026-12-03T12:53:15.160Z', count: 1 });
    expect(c.tools[0]).toMatchObject({
      toolId: 1,
      name: 'منشار كهربائي',
      hourlyPrice: 100,
      dailyPrice: 300,
      deposit: 1000,
      technicianFee: 500,
    });
    expect(c.summary).toEqual({
      perHour: 100,
      perDay: 300,
      depositTotal: 1000,
      deliveryTotal: 0,
      protectionPercent: 10,
      technicianFee: 500,
      technicianAvailable: true,
      unsupportedTools: [],
    });
  });

  it('accepts the documented summary shape too (technician object, hold object)', () => {
    const { technicianFee: _f, technicianAvailable: _a, ...summary } = cart.summary;
    const c = mapCart({
      ...cart,
      hold: { expiresAt: '2026-12-03T13:00:00Z', message: 'محجوزة لك' },
      summary: { ...summary, technician: { fee: 700, available: false, unsupportedTools: [3] } },
    });
    expect(c.expiresAt).toBe('2026-12-03T13:00:00Z');
    expect(c.holdMessage).toBe('محجوزة لك');
    expect(c.summary).toMatchObject({
      technicianFee: 700,
      technicianAvailable: false,
      unsupportedTools: [3],
    });
  });

  it('groups package lines under their package', () => {
    const line = cart.bookingItems[0];
    const c = mapCart({
      ...cart,
      bookingItems: [
        { ...line, packageId: 9 },
        { ...line, id: 2 },
      ],
      bookingPackages: [{ packageId: 9, package: { id: 9, name: 'تركيب رفوف' } }],
    });
    expect(c.packages).toHaveLength(1);
    expect(c.packages[0]).toMatchObject({ id: 9, name: 'تركيب رفوف' });
    expect(c.packages[0].lines).toHaveLength(1);
    expect(c.tools).toHaveLength(1);
    expect(c.count).toBe(2);
  });

  it('returns null when there is no cart', () => {
    expect(mapCart(null)).toBeNull();
    expect(mapCart('')).toBeNull();
  });

  it('maps an add result with its notice', () => {
    expect(mapAddToCart({ notice: 'أُضيفت الأدوات المتاحة فقط', cart }).notice).toBe(
      'أُضيفت الأدوات المتاحة فقط',
    );
    expect(mapAddToCart({ notice: null, cart }).notice).toBeNull();
  });

  it('reads a 409 cart conflict and ignores other errors', () => {
    const conflict = new ApiError({
      status: 409,
      code: 'CONFLICT',
      message: 'تغيّرت السلة',
      details: {
        removedTools: [{ toolId: 1, name: 'منشار كهربائي', unavailableCount: 1 }],
        splitPackages: [],
        cart,
      },
    });
    expect(cartConflictFromError(conflict)).toMatchObject({
      removedTools: [{ toolId: 1, name: 'منشار كهربائي', unavailableCount: 1 }],
      splitPackages: [],
      cart: { id: 1 },
    });
    expect(cartConflictFromError(new ApiError({ status: 422, code: 'X', message: '' }))).toBeNull();
    expect(cartConflictFromError(null)).toBeNull();
  });

  it('maps rental types both ways', () => {
    expect(toBackendRentalType('HOUR')).toBe('HOURLY');
    expect(toBackendRentalType('DAY')).toBe('DAILY');
    expect(fromBackendRentalType('HOURLY')).toBe('HOUR');
    expect(fromBackendRentalType('DAILY')).toBe('DAY');
  });
});
