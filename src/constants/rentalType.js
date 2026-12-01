import { defineEnum } from './defineEnum';

/** Rental unit for the whole booking (Booking.rentalType). */
export const RENTAL_TYPE = defineEnum({
  HOUR: 'بالساعة',
  DAY: 'باليوم',
});
