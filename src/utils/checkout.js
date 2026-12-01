import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RETURN_METHOD } from '@/constants/returnMethod';

/** C51: coordinates are needed only with DELIVERY or COLLECTION. */
export function needsLocation(draft) {
  return (
    draft.deliveryMethod === DELIVERY_METHOD.DELIVERY ||
    draft.returnMethod === RETURN_METHOD.COLLECTION
  );
}

/** What still blocks a quote, as step-addressable keys. */
export function missingForQuote(items, draft) {
  const missing = [];
  if (!items.length) missing.push('items');
  if (!draft.startTime) missing.push('startTime');
  if (!Number.isInteger(draft.duration) || draft.duration < 1) missing.push('duration');
  if (needsLocation(draft)) {
    const loc = draft.location;
    if (!loc || !Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) missing.push('location');
    if (!loc?.addressText?.trim()) missing.push('addressText');
  }
  return missing;
}

/**
 * The CheckoutInput sent to POST /bookings/quote and POST /bookings (docs/api-contract.md §3.3).
 * Choices only, no amounts (R3). Returns null while something required is missing.
 *
 * @param {import('@/store/cartStore').CartItem[]} items
 * @param {import('@/store/cartStore').BookingDraft} draft
 */
export function buildCheckoutInput(items, draft) {
  if (missingForQuote(items, draft).length) return null;
  return {
    items: items.map(({ kind, id }) => ({ kind, id })),
    rentalType: draft.rentalType,
    startTime: draft.startTime,
    duration: draft.duration,
    deliveryMethod: draft.deliveryMethod,
    returnMethod: draft.returnMethod,
    ...(needsLocation(draft)
      ? {
          location: {
            lat: draft.location.lat,
            lng: draft.location.lng,
            addressText: draft.location.addressText.trim(),
          },
        }
      : {}),
    protectionSelected: draft.protectionSelected,
    technicianRequested: draft.technicianRequested,
  };
}
