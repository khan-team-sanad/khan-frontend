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
  mapAdminUserList,
  mapAffectedBookings,
  mapEarnings,
  mapEarningsPayout,
  mapPayments,
  mapSafetyVideo,
  mapSettings,
  mapToolImages,
  mapToolToggle,
  mapUnit,
  SETTING_KEYS,
} from '@/api/mappers/admin';

const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  );

/**
 * Multipart body: arrays of files repeat the key; null/undefined/empty values are left out.
 * @param {Record<string, unknown>} fields
 */
function formData(fields) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) value.forEach((v) => form.append(key, v));
    else form.append(key, value instanceof Blob ? value : String(value));
  }
  return form;
}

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

  // ── Management on the backend's contract (khan-api collection, P10) ──
  /** @param {{ q?: string, categoryId?: string, isActive?: string, page?: number, pageSize?: number }} f */
  tools: ({ q, categoryId, isActive, page = 1, pageSize = 10 } = {}) =>
    http
      .get(endpoints.admin.tools, {
        params: clean({ page, limit: pageSize, search: q, categoryId, isActive }),
      })
      .then((d) => mapAdminToolList(d, { page, pageSize })),
  tool: (id) => http.get(endpoints.admin.tool(id)).then(mapAdminTool),

  /**
   * Creates a tool with its main image and first units in one multipart request. The copy
   * count is the length of `units` (FRONTEND_BREAKING_CHANGES 1.4: no `availableUnits`).
   * @param {{ image: File, unitCodes: string[] } & Record<string, unknown>} body
   */
  createTool: ({ image, unitCodes = [], ...fields }) =>
    http
      .post(
        endpoints.admin.tools,
        formData({
          ...fields,
          units: JSON.stringify(unitCodes.map((code) => ({ code, isOwnedByOwner: false }))),
          image,
        }),
      )
      .then(mapAdminTool),
  /** PATCH JSON; the full tool is re-read so the screen shows the server's state. */
  updateTool: (id, body) =>
    http.patch(endpoints.admin.tool(id), body).then(() => adminService.tool(id)),
  toggleTool: (id) => http.patch(endpoints.admin.toolToggle(id)).then(mapToolToggle),
  uploadSafetyVideo: (id, file) =>
    http.patch(endpoints.admin.toolSafetyVideo(id), formData({ video: file })).then(mapSafetyVideo),
  /** @param {File[]} files up to 5 */
  uploadToolImages: (toolId, files) =>
    http.post(endpoints.admin.toolImages(toolId), formData({ images: files })).then(mapToolImages),
  setPrimaryImage: (imageId) => http.patch(endpoints.admin.toolImagePrimary(imageId)),
  deleteToolImage: (imageId) => http.delete(endpoints.admin.toolImage(imageId)),

  /** A tool's units come with the tool on the backend. */
  units: (toolId) => adminService.tool(toolId).then((t) => t.units),
  /** @param {{ code: string, ownerId?: number | null, ownerCommissionRate?: number | null }} body */
  createUnit: (toolId, { code, ownerId, ownerCommissionRate }) =>
    http
      .post(
        endpoints.admin.units,
        clean({
          toolId: Number(toolId),
          code,
          isOwnedByOwner: Boolean(ownerId),
          ownerId,
          ownerCommissionRate: ownerId ? ownerCommissionRate : undefined,
        }),
      )
      .then((d) => mapUnit(d, toolId)),
  /** Only the code and the owner's rate can change (the backend refuses a RENTED unit). */
  updateUnit: (unitId, { code, ownerCommissionRate }) =>
    http
      .patch(endpoints.admin.unit(unitId), clean({ code, ownerCommissionRate }))
      .then((d) => mapUnit(d)),
  affectedBookings: (unitId) =>
    http.get(endpoints.admin.unitAffectedBookings(unitId)).then(mapAffectedBookings),

  packages: () => http.get(endpoints.admin.packages).then(mapAdminPackages),
  package: (id) => http.get(endpoints.admin.package(id)).then(mapAdminPackage),
  /**
   * Create: one multipart request with the tools. Update: the fields (multipart), then the
   * tool changes one by one (the backend edits tools separately); additions go first so the
   * package never becomes empty.
   * @param {{ id?: number, body: { name, description, hourlyPrice, dailyPrice, toolIds: number[], image?: File | null }, previousToolIds?: number[] }} input
   */
  savePackage: async ({ id, body, previousToolIds = [] }) => {
    const { toolIds, image, ...fields } = body;
    if (!id) {
      return http
        .post(
          endpoints.admin.packages,
          formData({
            ...fields,
            tools: JSON.stringify(toolIds.map((toolId) => ({ toolId, quantity: 1 }))),
            image,
          }),
        )
        .then(mapAdminPackage);
    }
    await http.patch(endpoints.admin.package(id), formData({ ...fields, image }));
    const before = new Set(previousToolIds.map(String));
    const after = new Set(toolIds.map(String));
    for (const toolId of toolIds.filter((t) => !before.has(String(t)))) {
      await http.post(endpoints.admin.packageTools(id), { toolId, quantity: 1 });
    }
    for (const toolId of previousToolIds.filter((t) => !after.has(String(t)))) {
      await http.delete(endpoints.admin.packageTool(id, toolId));
    }
    return adminService.package(id);
  },
  togglePackage: (id) => http.patch(endpoints.admin.packageToggle(id)).then(mapToolToggle),

  categories: () => http.get(endpoints.admin.categories).then(mapAdminCategories),
  createCategory: (body) => http.post(endpoints.admin.categories, body).then(mapAdminCategory),
  updateCategory: (id, body) =>
    http.patch(endpoints.admin.category(id), body).then(mapAdminCategory),
  deleteCategory: (id) => http.delete(endpoints.admin.category(id)),

  /**
   * The backend returns every user at once; filtering by role or text and paging happen
   * here (counts and strings, no amounts: R3 is not involved).
   * @param {{ role?: string, q?: string, page?: number, pageSize?: number }} f
   */
  users: ({ role, q, page = 1, pageSize = 20 } = {}) =>
    http.get(endpoints.admin.users).then((data) => {
      const needle = (q ?? '').trim();
      const all = mapAdminUserList(data).filter(
        (u) =>
          (!role || u.role === role) &&
          (!needle || u.phone.includes(needle) || (u.fullName ?? '').includes(needle)),
      );
      return {
        items: all.slice((page - 1) * pageSize, page * pageSize),
        total: all.length,
        page,
        pageSize,
        pageCount: Math.max(1, Math.ceil(all.length / pageSize)),
      };
    }),
  user: (id) => http.get(endpoints.admin.user(id)).then(mapAdminUser),
  /** @param {{ firstName, lastName, phone, password, role }} body */
  createUser: (body) => http.post(endpoints.admin.users, body).then(mapAdminUser),
  /** Block or unban, then re-read the user (the backend answers with a message only). */
  setBan: (id, isBanned) =>
    http
      .patch(isBanned ? endpoints.admin.userBlock(id) : endpoints.admin.userUnban(id))
      .then(() => adminService.user(id)),

  earnings: (filters) =>
    http.get(endpoints.admin.ownerEarnings, { params: clean(filters) }).then(mapEarnings),
  payoutEarnings: (earningIds) =>
    http.post(endpoints.admin.ownerEarningsPayout, { earningIds }).then(mapEarningsPayout),

  payments: (filters) =>
    http.get(endpoints.admin.payments, { params: clean(filters) }).then(mapPayments),

  settings: () => http.get(endpoints.admin.settings).then(mapSettings),
  /**
   * One PATCH /admin/settings/:key per changed value, then the list again.
   * @param {Record<string, number>} values form fields (see SETTING_KEYS)
   * @param {Record<string, number | null>} [previous] what the form started from
   */
  updateSettings: async (values, previous = {}) => {
    for (const [field, value] of Object.entries(values)) {
      // The key the server actually uses (names changed between releases), else the newest.
      const key = previous.keys?.[field] ?? SETTING_KEYS[field]?.[0];
      if (key && value !== previous[field]) {
        await http.patch(endpoints.admin.setting(key), { value });
      }
    }
    return adminService.settings();
  },
};
