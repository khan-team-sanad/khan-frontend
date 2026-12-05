import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { appConfig } from '@/config/appConfig';
import { DASHBOARD_PARTS, adminService } from '@/services/admin.service';
import { usePolling } from '@/hooks/ui/usePolling';

/** Today's board (P6.1), refreshed every 30 s while the tab is visible (§5.5, D1). */
export function useAdminDashboard() {
  const interval = usePolling(appConfig.polling.adminDashboard);
  // One query per part (not one Promise.all): a slow list never holds back the others.
  const results = useQueries({
    queries: DASHBOARD_PARTS.map((part) => ({
      queryKey: [...qk.admin.dashboard, part],
      queryFn: () => adminService.dashboardPart(part),
      refetchInterval: interval,
    })),
  });
  return Object.fromEntries(DASHBOARD_PARTS.map((part, i) => [part, results[i]]));
}

/** @param {{ status?: string, deliveryMethod?: string, search?: string, overdue?: boolean, from?: string, to?: string, page?: number }} filters */
export function useAdminBookings(filters) {
  const params = { ...filters, pageSize: appConfig.pageSize };
  return useQuery({
    queryKey: qk.admin.bookings(params),
    queryFn: () => adminService.bookings(params),
    placeholderData: keepPreviousData,
  });
}

export function useAdminBooking(id) {
  return useQuery({
    queryKey: qk.admin.booking(String(id)),
    queryFn: () => adminService.booking(id),
    enabled: id !== undefined && id !== null && id !== '',
  });
}

/** @param {{ status?: string, technicianId?: string, page?: number }} filters */
export function useAdminAssignments(filters) {
  const params = { ...filters, pageSize: appConfig.pageSize };
  return useQuery({
    queryKey: qk.admin.techRequests(params),
    queryFn: () => adminService.assignments(params),
    placeholderData: keepPreviousData,
  });
}

/** What each technician is owed (the server's totals). */
export function useTechnicianBalances() {
  return useQuery({
    queryKey: ['admin', 'techRequests', 'balances'],
    queryFn: adminService.technicianBalances,
  });
}
