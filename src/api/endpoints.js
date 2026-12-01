/**
 * API paths, relative to env.apiBaseUrl (/api/v1). Mirrors docs/api-contract.md.
 * Final names belong to the backend team; when they differ only this file changes.
 */
const id = (value) => encodeURIComponent(String(value));

export const endpoints = Object.freeze({
  auth: {
    otpRequest: '/auth/otp/request',
    otpVerify: '/auth/otp/verify',
    register: '/auth/register',
    login: '/auth/login',
    passwordReset: '/auth/password/reset',
    logout: '/auth/logout',
  },
  me: '/me',
  configPublic: '/config/public',

  categories: '/categories',
  tools: '/tools',
  tool: (toolId) => `/tools/${id(toolId)}`,
  packages: '/packages',
  package: (packageId) => `/packages/${id(packageId)}`,

  bookings: {
    quote: '/bookings/quote',
    list: '/bookings',
    create: '/bookings',
    detail: (bookingId) => `/bookings/${id(bookingId)}`,
    cancel: (bookingId) => `/bookings/${id(bookingId)}/cancel`,
  },

  technician: {
    openRequests: '/technician/requests/open',
    accept: (requestId) => `/technician/requests/${id(requestId)}/accept`,
    visits: '/technician/visits',
    visit: (visitId) => `/technician/visits/${id(visitId)}`,
    complete: (visitId) => `/technician/visits/${id(visitId)}/complete`,
  },

  owner: {
    units: '/owner/units',
    earnings: '/owner/earnings',
  },

  admin: {
    dashboard: '/admin/dashboard',
    bookings: '/admin/bookings',
    booking: (bookingId) => `/admin/bookings/${id(bookingId)}`,
    driver: (bookingId) => `/admin/bookings/${id(bookingId)}/driver`,
    handoverPreview: (bookingId) => `/admin/bookings/${id(bookingId)}/handover/preview`,
    handover: (bookingId) => `/admin/bookings/${id(bookingId)}/handover`,
    returnPreview: (bookingId) => `/admin/bookings/${id(bookingId)}/return/preview`,
    return: (bookingId) => `/admin/bookings/${id(bookingId)}/return`,
    cancel: (bookingId) => `/admin/bookings/${id(bookingId)}/cancel`,
    noShow: (bookingId) => `/admin/bookings/${id(bookingId)}/no-show`,

    techRequests: '/admin/technician-requests',
    techPayout: (requestId) => `/admin/technician-requests/${id(requestId)}/payout`,

    tools: '/admin/tools',
    tool: (toolId) => `/admin/tools/${id(toolId)}`,
    toolImages: (toolId) => `/admin/tools/${id(toolId)}/images`,
    toolImage: (toolId, imageId) => `/admin/tools/${id(toolId)}/images/${id(imageId)}`,
    toolUnits: (toolId) => `/admin/tools/${id(toolId)}/units`,
    unit: (unitId) => `/admin/units/${id(unitId)}`,
    unitAffectedBookings: (unitId) => `/admin/units/${id(unitId)}/affected-bookings`,

    packages: '/admin/packages',
    package: (packageId) => `/admin/packages/${id(packageId)}`,
    categories: '/admin/categories',
    category: (categoryId) => `/admin/categories/${id(categoryId)}`,

    users: '/admin/users',
    user: (userId) => `/admin/users/${id(userId)}`,
    userBan: (userId) => `/admin/users/${id(userId)}/ban`,

    ownerEarnings: '/admin/owner-earnings',
    ownerEarningsPayout: '/admin/owner-earnings/payout',
    payments: '/admin/payments',
    settings: '/admin/settings',
  },

  media: '/media',
});
