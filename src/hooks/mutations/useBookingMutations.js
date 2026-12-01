import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { bookingsService } from '@/services/bookings.service';

/**
 * POST /bookings (P4.8). On success the new booking is cached and `bookings` and `tools`
 * are invalidated (§5.4). The caller empties the cart and navigates.
 */
export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bookingsService.create,
    onSuccess: (booking) => {
      queryClient.setQueryData(qk.booking(String(booking.id)), booking);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['tools'] });
      queryClient.removeQueries({ queryKey: ['quote'] });
    },
  });
}

/** POST /bookings/:id/cancel within the customer window (C39, P5.3). */
export function useCancelBooking(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => bookingsService.cancel(id),
    onSuccess: (booking) => {
      queryClient.setQueryData(qk.booking(String(booking.id)), booking);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['tools'] });
    },
    onError: () => {
      // The server is the judge (R12): refresh so the button reflects its answer.
      queryClient.invalidateQueries({ queryKey: qk.booking(String(id)) });
    },
  });
}
