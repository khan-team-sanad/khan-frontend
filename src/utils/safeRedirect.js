// Intentional: reject control characters that browsers strip or reinterpret in URLs.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

/**
 * Returns `next` only when it is a same-origin app path; otherwise `fallback`.
 * Guards the ?next= login redirect against open redirects, including the
 * backslash bypass reported for react-router 6 (GHSA-wrjc-x8rr-h8h6).
 *
 * @param {string | null | undefined} next
 * @param {string} [fallback]
 */
export function safeRedirect(next, fallback = '/') {
  if (typeof next !== 'string' || next.length === 0) return fallback;
  let decoded;
  try {
    decoded = decodeURIComponent(next);
  } catch {
    return fallback;
  }
  for (const value of [next, decoded]) {
    if (!value.startsWith('/')) return fallback;
    if (value.startsWith('//')) return fallback;
    if (value.includes('\\')) return fallback;
    if (CONTROL_CHARS.test(value)) return fallback;
  }
  return next;
}
