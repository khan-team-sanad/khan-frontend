import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { appConfig } from '@/config/appConfig';
import { bookingsService } from '@/services/bookings.service';
import { useAuthStore } from '@/store/authStore';
import { useDebounce } from '@/hooks/ui/useDebounce';

/**
 * Live quote for the checkout (P4.5): re-requested when an input changes, after
 * `quoteDebounceMs`, cancelling the previous request. While the next quote loads the
 * previous figures stay on screen (dimmed by the caller via `isPlaceholderData`).
 * Nothing is computed locally (R3).
 *
 * @param {object | null} input CheckoutInput, or null while incomplete
 */
export function useBookingQuote(input) {
  const debounced = useDebounce(input, appConfig.quoteDebounceMs);
  // Show "updating" immediately while the debounce is pending.
  const pending = JSON.stringify(input) !== JSON.stringify(debounced);
  const query = useQuery({
    queryKey: qk.quote(debounced),
    queryFn: ({ signal }) => bookingsService.quote(debounced, { signal }),
    enabled: Boolean(debounced),
    placeholderData: keepPreviousData,
    staleTime: 0,
    gcTime: 60_000,
  });
  return { ...query, isUpdating: pending || query.isFetching };
}

/** @param {{ scope: 'CURRENT' | 'PAST', page?: number }} params */
export function useBookings({ scope, page = 1 }) {
  const token = useAuthStore((s) => s.token);
  const params = { scope, page, pageSize: appConfig.pageSize };
  return useQuery({
    queryKey: qk.bookings(params),
    queryFn: () => bookingsService.list(params),
    enabled: Boolean(token),
    placeholderData: keepPreviousData,
  });
}

export function useBooking(id) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: qk.booking(String(id)),
    queryFn: () => bookingsService.get(id),
    enabled: Boolean(token) && id !== undefined && id !== null && id !== '',
  });
}
