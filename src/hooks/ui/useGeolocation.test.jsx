import { afterEach, describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useGeolocation } from './useGeolocation';

const original = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

function mockGeolocation(impl) {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: impl === undefined ? undefined : { getCurrentPosition: impl },
  });
}

afterEach(() => {
  if (original) Object.defineProperty(navigator, 'geolocation', original);
  else delete navigator.geolocation;
});

describe('useGeolocation («موقعي الحالي», C51)', () => {
  it('resolves the coordinates and clears loading', async () => {
    let succeed;
    mockGeolocation((ok) => {
      succeed = ok;
    });
    const { result } = renderHook(() => useGeolocation());
    let pending;
    act(() => {
      pending = result.current.locate();
    });
    expect(result.current.loading).toBe(true);
    await act(async () => {
      succeed({ coords: { latitude: 33.5, longitude: 36.3 } });
      await expect(pending).resolves.toEqual({ lat: 33.5, lng: 36.3 });
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('a denied permission gives the Arabic hint to pick on the map', async () => {
    mockGeolocation((_ok, fail) => fail({ code: 1 }));
    const { result } = renderHook(() => useGeolocation());
    await act(async () => {
      await expect(result.current.locate()).resolves.toBeNull();
    });
    expect(result.current.error).toMatch(/إعدادات المتصفح/);
    expect(result.current.loading).toBe(false);
  });

  it('an unknown error code falls back to the generic message', async () => {
    mockGeolocation((_ok, fail) => fail({ code: 99 }));
    const { result } = renderHook(() => useGeolocation());
    await act(async () => {
      await result.current.locate();
    });
    expect(result.current.error).toMatch(/تعذّر تحديد موقعك/);
  });

  it('a browser without geolocation says so without throwing', async () => {
    mockGeolocation(undefined);
    const { result } = renderHook(() => useGeolocation());
    await act(async () => {
      await expect(result.current.locate()).resolves.toBeNull();
    });
    expect(result.current.error).toMatch(/لا يدعم/);
  });
});
