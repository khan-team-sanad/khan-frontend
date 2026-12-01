import { defineEnum } from './defineEnum';

/** User roles (C10, C68). One role per user. Drivers are not users (C10). */
export const ROLES = defineEnum({
  CUSTOMER: 'زبون',
  OWNER: 'صاحب أداة',
  TECHNICIAN: 'فني',
  ADMIN: 'مدير',
});

/** Roles allowed to use customer features: cart, checkout, my bookings (C68). */
export const CUSTOMER_FEATURE_ROLES = Object.freeze([
  ROLES.CUSTOMER,
  ROLES.OWNER,
  ROLES.TECHNICIAN,
]);

/** All signed-in roles. */
export const ALL_ROLES = ROLES.values;
