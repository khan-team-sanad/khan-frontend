import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import {
  mapAdminBooking,
  mapAdminBookingList,
  mapAdminDashboard,
  mapAdminTechRequests,
  mapHandoverPreview,
  mapReturnPreview,
  mapReturnResponse,
  mapTechPayout,
  mapAdminCategories,
  mapAdminCategory,
  mapAdminPackage,
  mapAdminPackages,
  mapAdminTool,
  mapAdminToolList,
  mapAdminUser,
  mapAdminUsers,
  mapAffectedBookings,
  mapEarnings,
  mapEarningsPayout,
  mapPayments,
  mapSettings,
  mapUnit,
  mapUnits,
} from '@/api/mappers/admin';

const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  );

/** Admin operations (docs/api-contract.md §3.6). */
export const adminService = {
  dashboard: () => http.get(endpoints.admin.dashboard).then(mapAdminDashboard),

  /** @param {{ status?: string, from?: string, to?: string, code?: string, phone?: string, page?: number }} filters */
  bookings: (filters) =>
    http.get(endpoints.admin.bookings, { params: clean(filters) }).then(mapAdminBookingList),

  booking: (id) => http.get(endpoints.admin.booking(id)).then(mapAdminBooking),

  setDriver: (id, body) => http.put(endpoints.admin.driver(id), body).then(mapAdminBooking),

  handoverPreview: (id, body) =>
    http.post(endpoints.admin.handoverPreview(id), body).then(mapHandoverPreview),

  handover: (id, body) => http.post(endpoints.admin.handover(id), body).then(mapAdminBooking),

  returnPreview: (id, body) =>
    http.post(endpoints.admin.returnPreview(id), body).then(mapReturnPreview),

  returnBooking: (id, body) => http.post(endpoints.admin.return(id), body).then(mapReturnResponse),

  cancel: (id, reason) => http.post(endpoints.admin.cancel(id), { reason }).then(mapAdminBooking),

  noShow: (id) => http.post(endpoints.admin.noShow(id)).then(mapAdminBooking),

  techRequests: (filters) =>
    http.get(endpoints.admin.techRequests, { params: clean(filters) }).then(mapAdminTechRequests),

  techPayout: (id) => http.post(endpoints.admin.techPayout(id)).then(mapTechPayout),

  // ── Management (docs/api-contract.md §3.7) ──
  tools: (filters) =>
    http.get(endpoints.admin.tools, { params: clean(filters) }).then(mapAdminToolList),
  tool: (id) => http.get(endpoints.admin.tool(id)).then(mapAdminTool),
  createTool: (body) => http.post(endpoints.admin.tools, body).then(mapAdminTool),
  updateTool: (id, body) => http.put(endpoints.admin.tool(id), body).then(mapAdminTool),
  deleteTool: (id) => http.delete(endpoints.admin.tool(id)),
  uploadToolImage: (id, file) => {
    const form = new FormData();
    form.append('file', file);
    return http.post(endpoints.admin.toolImages(id), form).then(mapAdminTool);
  },
  setPrimaryImage: (id, imageId) =>
    http.patch(endpoints.admin.toolImage(id, imageId), { isPrimary: true }).then(mapAdminTool),
  deleteToolImage: (id, imageId) =>
    http.delete(endpoints.admin.toolImage(id, imageId)).then(mapAdminTool),

  units: (toolId) => http.get(endpoints.admin.toolUnits(toolId)).then(mapUnits),
  createUnit: (toolId, body) => http.post(endpoints.admin.toolUnits(toolId), body).then(mapUnit),
  updateUnit: (unitId, body) => http.put(endpoints.admin.unit(unitId), body).then(mapUnit),
  affectedBookings: (unitId) =>
    http.get(endpoints.admin.unitAffectedBookings(unitId)).then(mapAffectedBookings),

  packages: () => http.get(endpoints.admin.packages).then(mapAdminPackages),
  createPackage: (body) => http.post(endpoints.admin.packages, body).then(mapAdminPackage),
  updatePackage: (id, body) => http.put(endpoints.admin.package(id), body).then(mapAdminPackage),
  deletePackage: (id) => http.delete(endpoints.admin.package(id)),

  categories: () => http.get(endpoints.admin.categories).then(mapAdminCategories),
  createCategory: (body) => http.post(endpoints.admin.categories, body).then(mapAdminCategory),
  updateCategory: (id, body) => http.put(endpoints.admin.category(id), body).then(mapAdminCategory),
  deleteCategory: (id) => http.delete(endpoints.admin.category(id)),

  users: (filters) =>
    http.get(endpoints.admin.users, { params: clean(filters) }).then(mapAdminUsers),
  user: (id) => http.get(endpoints.admin.user(id)).then(mapAdminUser),
  createUser: (body) => http.post(endpoints.admin.users, body).then(mapAdminUser),
  setBan: (id, isBanned) => http.put(endpoints.admin.userBan(id), { isBanned }).then(mapAdminUser),

  earnings: (filters) =>
    http.get(endpoints.admin.ownerEarnings, { params: clean(filters) }).then(mapEarnings),
  payoutEarnings: (earningIds) =>
    http.post(endpoints.admin.ownerEarningsPayout, { earningIds }).then(mapEarningsPayout),

  payments: (filters) =>
    http.get(endpoints.admin.payments, { params: clean(filters) }).then(mapPayments),

  settings: () => http.get(endpoints.admin.settings).then(mapSettings),
  updateSettings: (body) => http.put(endpoints.admin.settings, body).then(mapSettings),
};
