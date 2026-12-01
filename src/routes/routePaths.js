/** Route map (CLAUDE.md §7.13). Build links with these helpers, never with string literals. */
const seg = (value) => encodeURIComponent(String(value));

export const paths = Object.freeze({
  home: '/',

  tools: '/tools',
  tool: (id = ':id') => (id === ':id' ? '/tools/:id' : `/tools/${seg(id)}`),
  toolSafety: (id = ':id') => (id === ':id' ? '/tools/:id/safety' : `/tools/${seg(id)}/safety`),
  packages: '/packages',
  package: (id = ':id') => (id === ':id' ? '/packages/:id' : `/packages/${seg(id)}`),
  about: '/about',

  login: '/login',
  register: '/register',
  registerVerify: '/register/verify',
  registerPassword: '/register/password',
  forgotPassword: '/forgot-password',
  forgotPasswordVerify: '/forgot-password/verify',
  forgotPasswordReset: '/forgot-password/password',

  cart: '/cart',
  checkout: '/checkout',
  bookingConfirmed: (id = ':id') =>
    id === ':id' ? '/booking/:id/confirmed' : `/booking/${seg(id)}/confirmed`,

  accountBookings: '/account/bookings',
  accountBooking: (id = ':id') =>
    id === ':id' ? '/account/bookings/:id' : `/account/bookings/${seg(id)}`,
  accountProfile: '/account/profile',

  owner: '/owner',
  ownerEarnings: '/owner/earnings',

  technicianRequests: '/technician/requests',
  technicianVisits: '/technician/visits',
  technicianVisit: (id = ':id') =>
    id === ':id' ? '/technician/visits/:id' : `/technician/visits/${seg(id)}`,

  admin: '/admin',
  adminBookings: '/admin/bookings',
  adminBooking: (id = ':id') =>
    id === ':id' ? '/admin/bookings/:id' : `/admin/bookings/${seg(id)}`,
  adminTechRequests: '/admin/technician-requests',
  adminTools: '/admin/tools',
  adminTool: (id = ':id') => (id === ':id' ? '/admin/tools/:id' : `/admin/tools/${seg(id)}`),
  adminPackages: '/admin/packages',
  adminCategories: '/admin/categories',
  adminUsers: '/admin/users',
  adminUser: (id = ':id') => (id === ':id' ? '/admin/users/:id' : `/admin/users/${seg(id)}`),
  adminOwnerEarnings: '/admin/owner-earnings',
  adminPayments: '/admin/payments',
  adminSettings: '/admin/settings',

  devUi: '/dev/ui',
  devMock: '/dev/mock',

  forbidden: '/403',
});

/** /login?next=<path> (P2.5). */
export function loginWithNext(next) {
  if (!next || next === paths.login) return paths.login;
  return `${paths.login}?next=${encodeURIComponent(next)}`;
}
