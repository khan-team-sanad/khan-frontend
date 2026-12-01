import { useSyncExternalStore } from 'react';
import { serverClock } from '@/api/serverClock';

/**
 * Current server-clock offset in ms (§5.5). Re-renders when a new sample shifts it by ≥ 1 s.
 * @returns {{ offset: number, now: () => number }}
 */
export function useServerClock() {
  const offset = useSyncExternalStore(
    serverClock.subscribe,
    serverClock.offset,
    serverClock.offset,
  );
  return { offset, now: () => Date.now() + offset };
}
