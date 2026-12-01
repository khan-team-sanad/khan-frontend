import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { adminService } from '@/services/admin.service';
import { mediaService } from '@/services/media.service';
import { compressImage } from '@/utils/compressImage';

/**
 * Admin booking actions. Each one caches the returned booking and invalidates what it
 * affects (§5.4): the board, the lists, tools (availability) and the customer's view.
 */
function useBookingAction(id, mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (result) => {
      const booking = result?.booking ?? result;
      if (booking?.id) queryClient.setQueryData(qk.admin.booking(String(booking.id)), booking);
      queryClient.invalidateQueries({ queryKey: qk.admin.dashboard });
      queryClient.invalidateQueries({ queryKey: ['admin', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'techRequests'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'tools'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'earnings'] });
      queryClient.invalidateQueries({ queryKey: qk.booking(String(id)) });
      queryClient.invalidateQueries({ queryKey: ['tools'] });
    },
  });
}

export const useSetDriver = (id) =>
  useBookingAction(id, (body) => adminService.setDriver(id, body));
export const useHandover = (id) => useBookingAction(id, (body) => adminService.handover(id, body));
export const useReturnBooking = (id) =>
  useBookingAction(id, (body) => adminService.returnBooking(id, body));
export const useAdminCancel = (id) =>
  useBookingAction(id, (reason) => adminService.cancel(id, reason));
export const useNoShow = (id) => useBookingAction(id, () => adminService.noShow(id));

/** Previews are reads with a body: mutations without cache side effects. */
export const useHandoverPreview = (id) =>
  useMutation({ mutationFn: (body) => adminService.handoverPreview(id, body) });
export const useReturnPreview = (id) =>
  useMutation({ mutationFn: (body) => adminService.returnPreview(id, body) });

/** C64: record a technician payout (the amount is the server's). */
export function useTechPayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId) => adminService.techPayout(requestId),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'techRequests'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
    },
  });
}

/** Compress then upload a photo (C69). */
export function useUploadMedia() {
  return useMutation({
    mutationFn: async ({ file, onProgress }) =>
      mediaService.upload(await compressImage(file), { onProgress }),
  });
}
