import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useDebounce } from './useDebounce';
import { useMediaQuery, BREAKPOINT } from './useMediaQuery';
import { usePolling } from './usePolling';

afterEach(() => vi.useRealTimers());

describe('useDebounce', () => {
  it('returns the value after it settles', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 400), {
      initialProps: { v: 'a' },
    });
    rerender({ v: 'ab' });
    rerender({ v: 'abc' });
    expect(result.current).toBe('a');
    act(() => vi.advanceTimersByTime(399));
    expect(result.current).toBe('a');
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe('abc');
  });
});

describe('useMediaQuery', () => {
  it('reads and follows matchMedia', () => {
    const listeners = new Set();
    let matches = false;
    const original = window.matchMedia;
    window.matchMedia = (query) => ({
      media: query,
      get matches() {
        return matches;
      },
      addEventListener: (_e, l) => listeners.add(l),
      removeEventListener: (_e, l) => listeners.delete(l),
    });
    try {
      const { result, unmount } = renderHook(() => useMediaQuery(BREAKPOINT.xl));
      expect(result.current).toBe(false);
      act(() => {
        matches = true;
        listeners.forEach((l) => l());
      });
      expect(result.current).toBe(true);
      unmount();
      expect(listeners.size).toBe(0);
    } finally {
      window.matchMedia = original;
    }
  });
});

describe('usePolling (§5.5)', () => {
  function setVisibility(state) {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('polls while visible and pauses while hidden', () => {
    const { result } = renderHook(() => usePolling(30_000));
    expect(result.current).toBe(30_000);
    act(() => setVisibility('hidden'));
    expect(result.current).toBe(false);
    act(() => setVisibility('visible'));
    expect(result.current).toBe(30_000);
  });

  it('can be disabled', () => {
    const { result } = renderHook(() => usePolling(30_000, { enabled: false }));
    expect(result.current).toBe(false);
  });
});
