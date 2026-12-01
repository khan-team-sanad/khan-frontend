import { useEffect, useRef, useState } from 'react';
import { useServerClock } from './useServerClock';

/**
 * Remaining time until `target` on the server clock (§5.5, R12):
 * remaining = target − (Date.now() + offset). Ticks every second and calls
 * `onExpire` once when it reaches zero. The server stays the judge.
 *
 * @param {string | number | Date | null | undefined} target ISO time (e.g. cancellableUntil)
 * @param {{ onExpire?: () => void, intervalMs?: number }} [options]
 * @returns {{ remainingMs: number, expired: boolean, active: boolean }}
 */
export function useCountdown(target, { onExpire, intervalMs = 1000 } = {}) {
  const { offset } = useServerClock();
  const targetMs = target === null || target === undefined ? NaN : new Date(target).getTime();
  const valid = !Number.isNaN(targetMs);

  const compute = () => (valid ? Math.max(0, targetMs - (Date.now() + offset)) : 0);
  const [remainingMs, setRemainingMs] = useState(compute);

  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const firedFor = useRef(null);

  useEffect(() => {
    if (!valid) {
      setRemainingMs(0);
      return undefined;
    }
    const tick = () => {
      const next = Math.max(0, targetMs - (Date.now() + offset));
      setRemainingMs(next);
      if (next === 0 && firedFor.current !== targetMs) {
        firedFor.current = targetMs;
        onExpireRef.current?.();
      }
      return next;
    };
    if (tick() === 0) return undefined;
    const handle = setInterval(() => {
      if (tick() === 0) clearInterval(handle);
    }, intervalMs);
    return () => clearInterval(handle);
  }, [targetMs, offset, valid, intervalMs]);

  return { remainingMs, expired: valid && remainingMs === 0, active: valid && remainingMs > 0 };
}
