import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { adminService } from '@/services/admin.service';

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
export const useReturnItem = (id) =>
  useBookingAction(id, (body) => adminService.returnItem(id, body));
export const useMarkLost = (id) => useBookingAction(id, (body) => adminService.markLost(id, body));
export const useAdminCancel = (id) =>
  useBookingAction(id, (reason) => adminService.cancel(id, reason));
export const useNoShow = (id) => useBookingAction(id, () => adminService.noShow(id));

/** Technician payouts and reopening (C18, C64): amounts are the server's. */
function useTechAction(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'techRequests'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
      queryClient.invalidateQueries({ queryKey: qk.admin.dashboard });
    },
  });
}
/** @returns mutation of {{ technicianId: any, assignmentIds?: any[] }} */
export const usePayTechnician = () => useTechAction((input) => adminService.payTechnician(input));
export const useReopenAssignment = () => useTechAction((id) => adminService.reopenAssignment(id));
