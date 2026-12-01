import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { serverClock } from '@/api/serverClock';
import { useCountdown } from './useCountdown';

describe('useCountdown (R12, §5.5)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('counts down to the deadline and fires onExpire once', () => {
    const onExpire = vi.fn();
    const { result } = renderHook(() => useCountdown('2026-11-30T10:15:00Z', { onExpire }));
    expect(result.current.remainingMs).toBe(15 * 60_000);
    expect(result.current.active).toBe(true);

    act(() => vi.advanceTimersByTime(14 * 60_000));
    expect(result.current.remainingMs).toBe(60_000);

    act(() => vi.advanceTimersByTime(61_000));
    expect(result.current.remainingMs).toBe(0);
    expect(result.current.expired).toBe(true);
    expect(onExpire).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(10_000));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('corrects for the server clock offset', () => {
    // The server is 5 minutes ahead of this device: only 10 minutes are really left.
    act(() => {
      serverClock.sample('2026-11-30T10:05:00Z', Date.now());
    });
    const { result } = renderHook(() => useCountdown('2026-11-30T10:15:00Z'));
    expect(result.current.remainingMs).toBe(10 * 60_000);
  });

  it('is immediately expired for a past deadline', () => {
    const onExpire = vi.fn();
    const { result } = renderHook(() => useCountdown('2026-11-30T09:00:00Z', { onExpire }));
    expect(result.current.expired).toBe(true);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('is inactive without a deadline (no cancellableUntil from the server)', () => {
    const { result } = renderHook(() => useCountdown(null));
    expect(result.current).toEqual({ remainingMs: 0, expired: false, active: false });
  });
});
