import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { mapBooking, mapBookingList, mapQuote } from '@/api/mappers/booking';

/** Quote, checkout and the customer's bookings (docs/api-contract.md §3.3). */
export const bookingsService = {
  /** @param {object} input CheckoutInput */
  quote: (input, { signal } = {}) =>
    http.post(endpoints.bookings.quote, input, { signal }).then(mapQuote),

  /** @param {object} input CheckoutInput */
  create: (input) => http.post(endpoints.bookings.create, input).then(mapBooking),

  /** @param {{ scope: 'CURRENT' | 'PAST', page?: number }} params */
  list: (params) => http.get(endpoints.bookings.list, { params }).then(mapBookingList),

  get: (id) => http.get(endpoints.bookings.detail(id)).then(mapBooking),

  cancel: (id) => http.post(endpoints.bookings.cancel(id)).then(mapBooking),
};
