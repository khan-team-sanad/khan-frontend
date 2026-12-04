import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RETURN_METHOD } from '@/constants/returnMethod';

/** C51: coordinates are needed only with DELIVERY or COLLECTION. */
export function needsLocation(draft) {
  return (
    draft.deliveryMethod === DELIVERY_METHOD.DELIVERY ||
    draft.returnMethod === RETURN_METHOD.COLLECTION
  );
}

/** What blocks the delivery step: a map point and an address text when needed (C51). */
export function missingForDelivery(draft) {
  if (!needsLocation(draft)) return [];
  const missing = [];
  const loc = draft.location;
  if (!loc || !Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) missing.push('location');
  if (!loc?.addressText?.trim()) missing.push('addressText');
  return missing;
}

/** What blocks the rental step: a whole duration of at least 1. */
export function missingForRental(draft) {
  return Number.isInteger(draft.duration) && draft.duration >= 1 ? [] : ['duration'];
}

/** The delivery choices as the server cart takes them (PUT /bookings/cart/delivery). */
export function deliveryInput(draft) {
  return {
    deliveryMethod: draft.deliveryMethod,
    returnMethod: draft.returnMethod,
    location: needsLocation(draft) ? draft.location : null,
  };
}
