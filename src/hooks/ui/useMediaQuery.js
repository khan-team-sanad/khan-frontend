import { useSyncExternalStore } from 'react';

function getMatcher(query) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  return window.matchMedia(query);
}

/**
 * @param {string} query e.g. '(min-width: 1024px)'
 * @returns {boolean}
 */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const matcher = getMatcher(query);
      if (!matcher) return () => {};
      matcher.addEventListener('change', onChange);
      return () => matcher.removeEventListener('change', onChange);
    },
    () => getMatcher(query)?.matches ?? false,
    () => false,
  );
}

export const BREAKPOINT = Object.freeze({
  md: '(min-width: 768px)',
  lg: '(min-width: 1024px)',
  xl: '(min-width: 1280px)',
});
