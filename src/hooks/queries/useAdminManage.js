import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { appConfig } from '@/config/appConfig';
import { adminService } from '@/services/admin.service';

/** Admin management queries and mutations (P7). Each mutation invalidates what it changes (§5.4). */

const withPage = (filters) => ({ ...filters, pageSize: appConfig.pageSize });

export const useAdminTools = (filters) =>
  useQuery({
    queryKey: qk.admin.tools(withPage(filters)),
    queryFn: () => adminService.tools(withPage(filters)),
    placeholderData: keepPreviousData,
  });

/** All tools at once, for pickers (packages). */
export const useAllAdminTools = () =>
  useQuery({
    queryKey: qk.admin.tools({ all: true }),
    queryFn: () => adminService.tools({ pageSize: 500 }),
  });

export const useAdminTool = (id) =>
  useQuery({
    queryKey: qk.admin.tool(String(id)),
    queryFn: () => adminService.tool(id),
    enabled: Boolean(id),
  });

export const useUnits = (toolId) =>
  useQuery({
    queryKey: ['admin', 'units', String(toolId)],
    queryFn: () => adminService.units(toolId),
    enabled: Boolean(toolId),
  });

export const useAffectedBookings = (unitId, { enabled = true } = {}) =>
  useQuery({
    queryKey: ['admin', 'affected', String(unitId)],
    queryFn: () => adminService.affectedBookings(unitId),
    enabled: Boolean(unitId) && enabled,
  });

export const useAdminPackages = () =>
  useQuery({ queryKey: qk.admin.packages, queryFn: adminService.packages });
export const useAdminCategories = () =>
  useQuery({ queryKey: ['admin', 'categories'], queryFn: adminService.categories });

export const useAdminUsers = (filters) =>
  useQuery({
    queryKey: qk.admin.users(withPage(filters)),
    queryFn: () => adminService.users(withPage(filters)),
    placeholderData: keepPreviousData,
  });
export const useAdminUser = (id) =>
  useQuery({
    queryKey: qk.admin.user(String(id)),
    queryFn: () => adminService.user(id),
    enabled: Boolean(id),
  });

export const useEarnings = (filters) =>
  useQuery({
    queryKey: qk.admin.earnings(withPage(filters)),
    queryFn: () => adminService.earnings(withPage(filters)),
    placeholderData: keepPreviousData,
  });

export const usePayments = (filters) =>
  useQuery({
    queryKey: qk.admin.payments(withPage(filters)),
    queryFn: () => adminService.payments(withPage(filters)),
    placeholderData: keepPreviousData,
  });

export const useSettings = () =>
  useQuery({ queryKey: qk.admin.settings, queryFn: adminService.settings });

/** A mutation that invalidates the given key prefixes on success. */
function useInvalidating(mutationFn, prefixes) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => prefixes.forEach((queryKey) => queryClient.invalidateQueries({ queryKey })),
  });
}

const TOOLS = [['admin', 'tools'], ['admin', 'tool'], ['tools'], ['tool'], ['admin', 'dashboard']];

export const useSaveTool = (id) =>
  useInvalidating(
    (body) => (id ? adminService.updateTool(id, body) : adminService.createTool(body)),
    TOOLS,
  );
export const useDeleteTool = () => useInvalidating((id) => adminService.deleteTool(id), TOOLS);
export const useToolImages = (toolId) => ({
  upload: useInvalidating((file) => adminService.uploadToolImage(toolId, file), TOOLS),
  setPrimary: useInvalidating((imageId) => adminService.setPrimaryImage(toolId, imageId), TOOLS),
  remove: useInvalidating((imageId) => adminService.deleteToolImage(toolId, imageId), TOOLS),
});

const UNITS = [...TOOLS, ['admin', 'units'], ['admin', 'affected'], ['owner']];
export const useSaveUnit = (toolId) =>
  useInvalidating(
    ({ id, body }) =>
      id ? adminService.updateUnit(id, body) : adminService.createUnit(toolId, body),
    UNITS,
  );

const PACKAGES = [qk.admin.packages, ['packages'], ['package']];
export const useSavePackage = () =>
  useInvalidating(
    ({ id, body }) =>
      id ? adminService.updatePackage(id, body) : adminService.createPackage(body),
    PACKAGES,
  );
export const useDeletePackage = () =>
  useInvalidating((id) => adminService.deletePackage(id), PACKAGES);

const CATEGORIES = [['admin', 'categories'], qk.categories];
export const useSaveCategory = () =>
  useInvalidating(
    ({ id, body }) =>
      id ? adminService.updateCategory(id, body) : adminService.createCategory(body),
    CATEGORIES,
  );
export const useDeleteCategory = () =>
  useInvalidating((id) => adminService.deleteCategory(id), CATEGORIES);

const USERS = [
  ['admin', 'users'],
  ['admin', 'user'],
];
export const useCreateUser = () => useInvalidating((body) => adminService.createUser(body), USERS);
export const useSetBan = (id) =>
  useInvalidating((isBanned) => adminService.setBan(id, isBanned), USERS);

export const usePayoutEarnings = () =>
  useInvalidating(
    (ids) => adminService.payoutEarnings(ids),
    [['admin', 'earnings'], ['admin', 'payments'], ['owner']],
  );

export const useSaveSettings = () =>
  useInvalidating((body) => adminService.updateSettings(body), [qk.admin.settings]);
