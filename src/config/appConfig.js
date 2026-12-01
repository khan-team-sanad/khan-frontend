/**
 * Frontend-only configuration (P1.5). Business values owned by the backend env
 * (buffer, grace period, cancel window, HQ location) must NOT be duplicated here (R13):
 * they come from GET /config/public.
 */
export const appConfig = Object.freeze({
  timeZone: 'Asia/Damascus',
  /** Intl locale: Syrian Arabic with Latin (western) digits (G10). */
  locale: 'ar-SY-u-nu-latn',
  numberLocale: 'en-US',
  currency: Object.freeze({ code: 'SYP', label: 'ل.س' }),

  images: Object.freeze({
    maxUploadMB: 1,
    maxWidthOrHeight: 1600,
    acceptedTypes: Object.freeze(['image/jpeg', 'image/png', 'image/webp']),
  }),

  /** Polling intervals in ms (§5.5). Reviewed in P9. */
  polling: Object.freeze({
    technicianOpenRequests: 30_000,
    adminDashboard: 30_000,
  }),

  /** Debounce for quote requests (P4.5). */
  quoteDebounceMs: 400,

  pageSize: 12,

  /** Toast auto-dismiss in ms. */
  toastDurationMs: 5_000,
});
