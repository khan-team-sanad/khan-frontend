import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { cartConflictFromError } from '@/api/mappers/cart';
import { bookingsService, cartService } from '@/services/bookings.service';

/** The tools' status now (OQ-37) changes whenever copies are held or freed. */
function refreshAvailability(queryClient) {
  queryClient.invalidateQueries({ queryKey: ['tools'] });
  queryClient.invalidateQueries({ queryKey: ['tool'] });
}

/** Cart mutations put the server's new cart in the cache, or re-read it (§5.4). */
function useCartMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (result) => {
      const cart = result && 'cart' in result ? result.cart : result;
      if (cart && typeof cart === 'object' && 'summary' in cart) {
        queryClient.setQueryData(qk.cart, cart);
      } else {
        queryClient.invalidateQueries({ queryKey: qk.cart });
      }
      refreshAvailability(queryClient);
    },
    // A refused add usually means the copies were just taken: show the tool's new status.
    onError: () => refreshAvailability(queryClient),
  });
}

/** @returns mutation of { kind: 'TOOL' | 'PACKAGE', id } → { notice, cart } */
export function useAddToCart() {
  return useCartMutation(({ kind, id }) =>
    kind === 'PACKAGE' ? cartService.addPackage(id) : cartService.addTool({ toolId: id }),
  );
}

/** @returns mutation of { kind: 'TOOL', id: lineId } | { kind: 'PACKAGE', id: packageId } */
export function useRemoveFromCart() {
  return useCartMutation(({ kind, id }) =>
    kind === 'PACKAGE' ? cartService.removePackage(id) : cartService.removeItem(id),
  );
}

/** PUT /bookings/cart/delivery; the server answers with the re-priced cart. */
export function useSetCartDelivery() {
  return useCartMutation((input) => cartService.setDelivery(input));
}

/**
 * POST /bookings/confirm. On success the booking is cached and the cart is gone. On a 409
 * the server changed the cart (1.5): its new cart replaces ours, and the caller shows why.
 */
export function useConfirmBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bookingsService.confirm,
    onSuccess: (booking) => {
      queryClient.setQueryData(qk.booking(String(booking.id)), booking);
      queryClient.setQueryData(qk.cart, null);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['tools'] });
    },
    onError: (error) => {
      const conflict = cartConflictFromError(error);
      if (conflict?.cart) queryClient.setQueryData(qk.cart, conflict.cart);
      else queryClient.invalidateQueries({ queryKey: qk.cart });
    },
  });
}

/** PATCH /bookings/:id/cancel within the customer window (C39, P5.3). */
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
