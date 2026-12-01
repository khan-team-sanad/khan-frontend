/**
 * Server clock offset (§5.5, OQ-15). offset = serverTime − Date.now().
 * Fed by api/client.js from the X-Server-Time header (or body.serverTime, or Date).
 * Read through hooks/ui/useServerClock.
 */
let offsetMs = 0;
let hasSample = false;
const listeners = new Set();

export const serverClock = {
  /** @param {string | number | Date | null | undefined} serverTime */
  sample(serverTime, localNow = Date.now()) {
    if (serverTime === null || serverTime === undefined || serverTime === '') return false;
    const parsed = new Date(serverTime).getTime();
    if (Number.isNaN(parsed)) return false;
    const next = parsed - localNow;
    // Ignore sub-second jitter so subscribers do not re-render on every response.
    if (hasSample && Math.abs(next - offsetMs) < 1000) return false;
    offsetMs = next;
    hasSample = true;
    listeners.forEach((listener) => listener());
    return true;
  },
  offset() {
    return offsetMs;
  },
  now() {
    return Date.now() + offsetMs;
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Test helper. */
  reset() {
    offsetMs = 0;
    hasSample = false;
    listeners.forEach((listener) => listener());
  },
};
