import { useCallback, useState } from 'react';

/** Arabic messages for the browser's geolocation error codes. */
const MESSAGES = {
  1: 'لم تسمح للموقع بمعرفة مكانك. فعّل الإذن من إعدادات المتصفح، أو حدّد الموقع على الخريطة.',
  2: 'تعذّر تحديد موقعك الآن. حدّده على الخريطة.',
  3: 'استغرق تحديد موقعك وقتاً طويلاً. حاول مجدداً أو حدّده على الخريطة.',
  unsupported: 'متصفحك لا يدعم تحديد الموقع. حدّده على الخريطة.',
};

/**
 * «موقعي الحالي» (C51). Requires HTTPS in production (P11.2).
 * @returns {{ locate: () => Promise<{ lat: number, lng: number } | null>, loading: boolean, error: string | null }}
 */
export function useGeolocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const locate = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError(MESSAGES.unsupported);
      return Promise.resolve(null);
    }
    setLoading(true);
    setError(null);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLoading(false);
          resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        (err) => {
          setLoading(false);
          setError(MESSAGES[err.code] ?? MESSAGES[2]);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
      );
    });
  }, []);

  return { locate, loading, error };
}
