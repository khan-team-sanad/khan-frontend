import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { mapBooking, mapBookingList } from '@/api/mappers/booking';
import { mapAddToCart, mapCart, toBackendRentalType } from '@/api/mappers/cart';

/**
 * The server cart (khan-api Full, 2026-12-03). Signed-in customers only; adding holds
 * copies for a few minutes (the server's `expiresAt`).
 */
export const cartService = {
  get: () => http.get(endpoints.bookings.cart).then(mapCart),

  /** @param {{ toolId: any, quantity?: number }} input */
  addTool: ({ toolId, quantity = 1 }) =>
    http
      .post(endpoints.bookings.cartItems, { toolId: Number(toolId), quantity })
      .then(mapAddToCart),

  /** A package; if incomplete the server adds what is available and sends a notice. */
  addPackage: (packageId) =>
    http.post(endpoints.bookings.cartItems, { packageId: Number(packageId) }).then(mapAddToCart),

  // The server answers a removal with the cart in its raw shape. Resolve to nothing so the
  // raw body never reaches the cache: the mutation then re-reads the cart through mapCart.
  removeItem: (itemId) => http.delete(endpoints.bookings.cartItem(itemId)).then(() => null),

  removePackage: (packageId) =>
    http.delete(endpoints.bookings.cartPackage(packageId)).then(() => null),

  /**
   * Delivery and return on the cart. With DELIVERY or COLLECTION the location goes too (C51);
   * the server prices delivery from it.
   * @param {{ deliveryMethod: string, returnMethod: string, location?: { lat: number, lng: number, addressText: string } | null }} input
   */
  setDelivery: ({ deliveryMethod, returnMethod, location }) =>
    http
      .put(endpoints.bookings.cartDelivery, {
        deliveryMethod,
        returnMethod,
        ...(location
          ? {
              addressText: location.addressText,
              latitude: location.lat,
              longitude: location.lng,
            }
          : {}),
      })
      .then(mapCart),
};

/** Confirming the cart and the customer's bookings. */
export const bookingsService = {
  /**
   * Turns the cart into a CONFIRMED booking. A 409 means the server changed the cart
   * (see cartConflictFromError).
   * @param {{ rentalType: 'HOUR' | 'DAY', duration: number, protectionSelected: boolean, technicianRequested: boolean }} input
   */
  confirm: ({ rentalType, duration, protectionSelected, technicianRequested }) =>
    http
      .post(endpoints.bookings.confirm, {
        rentalType: toBackendRentalType(rentalType),
        duration,
        withProtection: Boolean(protectionSelected),
        withTechnician: Boolean(technicianRequested),
      })
      .then(mapBooking),

  /** @param {{ page?: number, pageSize?: number, status?: string }} params */
  list: ({ page = 1, pageSize = 10, status } = {}) =>
    http
      .get(endpoints.bookings.my, {
        params: { page, limit: pageSize, ...(status ? { status } : {}) },
      })
      .then((d) => mapBookingList(d, { page, pageSize })),

  get: (id) => http.get(endpoints.bookings.detail(id)).then(mapBooking),

  cancel: (id) => http.patch(endpoints.bookings.cancel(id), {}).then(mapBooking),
};
