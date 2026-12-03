import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT } from '@/store/cartStore';
import { deliveryInput, missingForDelivery, missingForRental, needsLocation } from './checkout';

const draft = (patch = {}) => ({ ...EMPTY_DRAFT, ...patch });
const loc = { lat: 33.52, lng: 36.27, addressText: 'المزرعة' };

describe('delivery input for the server cart (C50, C51)', () => {
  it.each([
    ['PICKUP', 'SELF', false],
    ['DELIVERY', 'SELF', true],
    ['PICKUP', 'COLLECTION', true],
    ['DELIVERY', 'COLLECTION', true],
  ])('%s + %s → location %s', (deliveryMethod, returnMethod, withLocation) => {
    const d = draft({ deliveryMethod, returnMethod, location: loc });
    expect(needsLocation(d)).toBe(withLocation);
    expect(deliveryInput(d)).toEqual({
      deliveryMethod,
      returnMethod,
      location: withLocation ? loc : null,
    });
  });

  it('names what blocks each step', () => {
    expect(missingForDelivery(draft())).toEqual([]);
    expect(missingForDelivery(draft({ deliveryMethod: 'DELIVERY' }))).toEqual([
      'location',
      'addressText',
    ]);
    expect(
      missingForDelivery(
        draft({ returnMethod: 'COLLECTION', location: { ...loc, addressText: ' ' } }),
      ),
    ).toEqual(['addressText']);
    expect(missingForRental(draft())).toEqual([]);
    expect(missingForRental(draft({ duration: 0 }))).toEqual(['duration']);
    expect(missingForRental(draft({ duration: 1.5 }))).toEqual(['duration']);
  });
});
