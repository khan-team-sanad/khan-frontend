/**
 * Frontend-only configuration (P1.5). Business values owned by the backend env
 * (buffer, grace period, cancel window, HQ location) must NOT be duplicated here (R13).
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
    /** A tool's status now (OQ-37): copies get held and freed while a customer browses. */
    toolAvailability: 30_000,
  }),

  /**
   * Where the delivery map opens before the customer drops a pin: the centre of Damascus,
   * a viewport only. The backend has no public HQ location (no /config/public, OQ-54) and
   * computes the fees from the pin, never from this point.
   */
  map: Object.freeze({ initialCenter: Object.freeze({ lat: 33.5138, lng: 36.2765 }) }),

  /** Debounce for quote requests (P4.5). */
  quoteDebounceMs: 400,

  pageSize: 12,

  /** Toast auto-dismiss in ms. */
  toastDurationMs: 5_000,
});
