/**
 * API paths, relative to env.apiBaseUrl (/api/v1). Mirrors docs/api-contract.md.
 * Final names belong to the backend team; when they differ only this file changes.
 */
const id = (value) => encodeURIComponent(String(value));

export const endpoints = Object.freeze({
  // P10: the backend's auth contract (Postman collection, 2026-12-02). See contract-diff.md.
  auth: {
    register: '/auth/register',
    verifyOtp: '/auth/verify-otp',
    login: '/auth/login',
    refresh: '/auth/refresh',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
    logout: '/auth/logout',
  },
  /** OQ-44: not in the collection; GET /users/me answers 401 without a token, so it is tried. */
  me: '/users/me',
  /** PATCH /users { fullName } updates the signed-in user (collection). */
  meUpdate: '/users',
  configPublic: '/config/public',

  categories: '/categories',
  tools: '/tools',
  tool: (toolId) => `/tools/${id(toolId)}`,
  packages: '/packages',
  package: (packageId) => `/packages/${id(packageId)}`,

  // The customer's cart and bookings on the backend («Khan API — Full», 2026-12-03).
  bookings: {
    cart: '/bookings/cart',
    cartItems: '/bookings/cart/items',
    cartItem: (itemId) => `/bookings/cart/items/${id(itemId)}`,
    cartPackage: (packageId) => `/bookings/cart/packages/${id(packageId)}`,
    cartDelivery: '/bookings/cart/delivery',
    confirm: '/bookings/confirm',
    my: '/bookings/my',
    detail: (bookingId) => `/bookings/${id(bookingId)}`,
    cancel: (bookingId) => `/bookings/${id(bookingId)}/cancel`,
  },

  // khan-api Full (2026-12-03): TECHNICIAN role.
  technician: {
    openRequests: '/technician-requests/open',
    accept: (requestId) => `/technician-requests/${id(requestId)}/accept`,
    complete: (requestId) => `/technician-requests/${id(requestId)}/complete`,
    visits: '/technician-requests/my',
    visit: (requestId) => `/technician-requests/my/${id(requestId)}`,
    summary: '/technician-requests/my/summary',
    payouts: '/technician-requests/my/payouts',
  },

  // khan-api Full (2026-12-03): OWNER role. There is no endpoint for the owner's units.
  owner: {
    earnings: '/owner-earnings/my',
    summary: '/owner-earnings/my/summary',
    payouts: '/owner-earnings/my/payouts',
  },

  admin: {
    // Daily operations (khan-api Full §5, §7). No /admin/dashboard: the board is composed
    // from /admin/bookings filters (OQ-53).
    bookings: '/admin/bookings',
    booking: (bookingId) => `/admin/bookings/${id(bookingId)}`,
    driver: (bookingId) => `/admin/bookings/${id(bookingId)}/driver`,
    itemUnit: (bookingId, itemId) => `/admin/bookings/${id(bookingId)}/items/${id(itemId)}/unit`,
    handover: (bookingId) => `/admin/bookings/${id(bookingId)}/handover`,
    itemReturn: (bookingId, itemId) =>
      `/admin/bookings/${id(bookingId)}/items/${id(itemId)}/return`,
    itemLost: (bookingId, itemId) => `/admin/bookings/${id(bookingId)}/items/${id(itemId)}/lost`,
    cancel: (bookingId) => `/admin/bookings/${id(bookingId)}/cancel`,
    noShow: (bookingId) => `/admin/bookings/${id(bookingId)}/no-show`,

    assignments: '/admin/technician-assignments',
    assignment: (assignmentId) => `/admin/technician-assignments/${id(assignmentId)}`,
    assignmentBalances: '/admin/technician-assignments/balances',
    assignmentPay: '/admin/technician-assignments/pay',
    assignmentReopen: (assignmentId) => `/admin/technician-assignments/${id(assignmentId)}/reopen`,

    // Management: the backend's paths (khan-api collection «4. Admin Dashboard», P10).
    tools: '/admin/tools',
    tool: (toolId) => `/admin/tools/${id(toolId)}`,
    toolToggle: (toolId) => `/admin/tools/${id(toolId)}/toggle-active`,
    toolSafetyVideo: (toolId) => `/admin/tools/${id(toolId)}/safety-video`,
    toolSafetyQr: (toolId) => `/admin/tools/${id(toolId)}/safety-video-qr`,
    toolImages: (toolId) => `/admin/tool-images/${id(toolId)}`,
    toolImagePrimary: (imageId) => `/admin/tool-images/${id(imageId)}/primary`,
    toolImage: (imageId) => `/admin/tool-images/${id(imageId)}`,
    units: '/admin/tool-units',
    unit: (unitId) => `/admin/tool-units/${id(unitId)}`,
    unitStatus: (unitId) => `/admin/tool-units/${id(unitId)}/status`,

    packages: '/admin/packages',
    package: (packageId) => `/admin/packages/${id(packageId)}`,
    packageToggle: (packageId) => `/admin/packages/${id(packageId)}/toggle-active`,
    packageTools: (packageId) => `/admin/packages/${id(packageId)}/tools`,
    packageTool: (packageId, toolId) => `/admin/packages/${id(packageId)}/tools/${id(toolId)}`,
    categories: '/admin/categories',
    category: (categoryId) => `/admin/categories/${id(categoryId)}`,

    users: '/admin/users',
    user: (userId) => `/admin/users/${id(userId)}`,
    userBlock: (userId) => `/admin/users/${id(userId)}/block`,
    userUnban: (userId) => `/admin/users/${id(userId)}/unban`,

    ownerEarnings: '/admin/owner-earnings',
    ownerEarningBalances: '/admin/owner-earnings/balances',
    ownerEarningsPay: '/admin/owner-earnings/pay',
    payments: '/payments',
    paymentSummary: '/payments/summary',
    settings: '/admin/settings',
    setting: (key) => `/admin/settings/${id(key)}`,
  },
});
