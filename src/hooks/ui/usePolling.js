import { useEffect, useState } from 'react';

function isVisible() {
  return typeof document === 'undefined' || document.visibilityState !== 'hidden';
}

/**
 * Polling interval for TanStack Query's `refetchInterval` (§5.5, D1): returns
 * `intervalMs` while the tab is visible and `false` while hidden, so background
 * tabs do not keep hitting the server.
 *
 * Usage: useQuery({ ..., refetchInterval: usePolling(appConfig.polling.adminDashboard) })
 *
 * @param {number} intervalMs
 * @param {{ enabled?: boolean }} [options]
 * @returns {number | false}
 */
export function usePolling(intervalMs, { enabled = true } = {}) {
  const [visible, setVisible] = useState(isVisible);
  useEffect(() => {
    const onChange = () => setVisible(isVisible());
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return enabled && visible ? intervalMs : false;
}
