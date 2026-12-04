import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { appConfig } from '@/config/appConfig';
import { ERROR_CODE } from '@/api/errors';
import { ownerService, technicianService } from '@/services/roles.service';
import { usePolling } from '@/hooks/ui/usePolling';

/** Open requests, refreshed every 30 s while visible (§5.5, D1: no notifications). */
export function useOpenRequests() {
  const interval = usePolling(appConfig.polling.technicianOpenRequests);
  return useQuery({
    queryKey: qk.techOpen,
    queryFn: technicianService.openRequests,
    refetchInterval: interval,
  });
}

/**
 * Accept a request (C1). On REQUEST_ALREADY_TAKEN or an expired request the item is removed
 * from the cached list at once (P8.2); the caller shows the message.
 */
export function useAcceptRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => technicianService.accept(id),
    onSuccess: (visit) => {
      queryClient.setQueryData(qk.techVisit(String(visit.id)), visit);
      queryClient.invalidateQueries({ queryKey: qk.techOpen });
      queryClient.invalidateQueries({ queryKey: ['technician', 'visits'] });
    },
    onError: (error, id) => {
      if (
        error.status === 409 ||
        [ERROR_CODE.REQUEST_ALREADY_TAKEN, ERROR_CODE.INVALID_STATE].includes(error.code)
      ) {
        queryClient.setQueryData(qk.techOpen, (list) =>
          list?.filter((r) => String(r.id) !== String(id)),
        );
      }
    },
  });
}

/** @param {'UPCOMING' | 'PAST'} scope */
export function useVisits(scope, page = 1) {
  return useQuery({
    queryKey: [...qk.techVisits(scope), page],
    queryFn: () => technicianService.visits({ scope, page, pageSize: appConfig.pageSize }),
    placeholderData: keepPreviousData,
  });
}

export function useVisit(id) {
  return useQuery({
    queryKey: qk.techVisit(String(id)),
    queryFn: () => technicianService.visit(id),
    enabled: Boolean(id),
  });
}

export function useCompleteVisit(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => technicianService.complete(id),
    onSuccess: (visit) => {
      queryClient.setQueryData(qk.techVisit(String(id)), visit);
      queryClient.invalidateQueries({ queryKey: ['technician', 'visits'] });
    },
  });
}

/** The owner's earnings with the server's totals (C59–C62). A failed summary shows "—". */
export const useOwnerEarnings = () =>
  useQuery({
    queryKey: qk.ownerEarnings,
    queryFn: async () => {
      const [list, summary] = await Promise.all([
        ownerService.earnings(),
        ownerService.summary().catch(() => ({ pendingTotal: null, paidTotal: null })),
      ]);
      return { ...summary, items: list.items };
    },
  });

/** The technician's totals (C64): what the admin still owes and what was paid, from the server. */
export const useTechnicianSummary = () =>
  useQuery({ queryKey: qk.techEarnings, queryFn: technicianService.summary });

/** Cash payouts the admin handed to the technician, newest first. */
export const useTechnicianPayouts = (page = 1) =>
  useQuery({
    queryKey: qk.techPayouts(page),
    queryFn: () => technicianService.payouts({ page, pageSize: appConfig.pageSize }),
    placeholderData: keepPreviousData,
  });

/** Cash payouts the admin handed to the owner (C59), newest first. */
export const useOwnerPayouts = (page = 1) =>
  useQuery({
    queryKey: qk.ownerPayouts(page),
    queryFn: () => ownerService.payouts({ page, pageSize: appConfig.pageSize }),
    placeholderData: keepPreviousData,
  });
