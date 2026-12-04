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
    queryFn: () => adminService.tools({ pageSize: 100 }),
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

/** The safety-video QR, drawn by the backend (C86). */
export const useSafetyQr = (toolId, { enabled = true } = {}) =>
  useQuery({
    queryKey: ['admin', 'safetyQr', String(toolId)],
    queryFn: () => adminService.safetyQr(toolId),
    enabled: Boolean(toolId) && enabled,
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

export const useOwnerBalances = () =>
  useQuery({ queryKey: ['admin', 'earnings', 'balances'], queryFn: adminService.ownerBalances });

export const usePayments = (filters) =>
  useQuery({
    queryKey: qk.admin.payments(withPage(filters)),
    queryFn: () => adminService.payments(withPage(filters)),
    placeholderData: keepPreviousData,
  });

/** In, out and net for the same period, as the server sums them (R3). */
export const usePaymentSummary = ({ from, to } = {}) =>
  useQuery({
    queryKey: ['admin', 'payments', 'summary', { from, to }],
    queryFn: () => adminService.paymentSummary({ from, to }),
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

/** Create (multipart, with the main image and first units) or update (PATCH). */
export const useSaveTool = (id) =>
  useInvalidating(
    (body) => (id ? adminService.updateTool(id, body) : adminService.createTool(body)),
    TOOLS,
  );
export const useDeleteTool = () =>
  useInvalidating((id) => adminService.deleteTool(id), TOOLS);
export const useUploadSafetyVideo = (toolId) =>
  // The QR card points at the video, so a new video refreshes it too.
  useInvalidating(
    (file) => adminService.uploadSafetyVideo(toolId, file),
    [...TOOLS, ['admin', 'safetyQr']],
  );
export const useToolImages = () => ({
  upload: useInvalidating(
    ({ toolId, files }) => adminService.uploadToolImages(toolId, files),
    TOOLS,
  ),
  setPrimary: useInvalidating((imageId) => adminService.setPrimaryImage(imageId), TOOLS),
  remove: useInvalidating((imageId) => adminService.deleteToolImage(imageId), TOOLS),
});

const UNITS = [...TOOLS, ['admin', 'units'], ['owner']];
export const useSaveUnit = (toolId) =>
  useInvalidating(
    ({ id, body }) =>
      id ? adminService.updateUnit(id, body) : adminService.createUnit(toolId, body),
    UNITS,
  );
/** Manual status change (C83, C98). */
export const useSetUnitStatus = () =>
  useInvalidating(({ id, status }) => adminService.setUnitStatus(id, status), UNITS);

const PACKAGES = [qk.admin.packages, ['packages'], ['package']];
/** @param {{ id?: number, body: object, previousTools?: { toolId: number, quantity: number }[] }} input */
export const useSavePackage = () =>
  useInvalidating((input) => adminService.savePackage(input), PACKAGES);
/** No delete on the backend: a package is hidden or shown instead. */
export const useTogglePackage = () =>
  useInvalidating((id) => adminService.togglePackage(id), PACKAGES);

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

/** @param {{ ownerId: any, earningIds?: any[] }} input */
export const usePayOwner = () =>
  useInvalidating(
    (input) => adminService.payOwner(input),
    [['admin', 'earnings'], ['admin', 'payments'], ['owner']],
  );

/** @param {{ values: Record<string, number>, previous: Record<string, number | null> }} input */
export const useSaveSettings = () =>
  useInvalidating(
    ({ values, previous }) => adminService.updateSettings(values, previous),
    [qk.admin.settings],
  );
