import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import {
  mapAdminCategories,
  mapAdminCategory,
  mapAdminPackage,
  mapAdminPackages,
  mapAdminTool,
  mapAdminToolList,
  mapAdminUser,
  mapAdminUserList,
  mapSafetyVideo,
  mapSettings,
  mapToolImages,
  mapToolToggle,
  mapUnit,
  SETTING_KEYS,
} from '@/api/mappers/admin';
import {
  dashboardEntry,
  mapAdminAssignment,
  mapAdminAssignments,
  mapAdminBooking,
  mapAdminBookingList,
  mapAdminEarnings,
  mapBalances,
  mapPaymentSummary,
  mapPayments,
  mapSafetyQr,
} from '@/api/mappers/adminOps';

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

/**
 * Date filters: the backend reads `to=YYYY-MM-DD` as that day's first instant (live check,
 * 2026-12-03), so a picked «to» day would be left out. A date-only `to` becomes the end of
 * that day in Damascus (UTC+3 all year); `from` stays the day's start.
 * @param {{ from?: string, to?: string }} filters
 */
export function withDayRange(filters) {
  const { to } = filters;
  return /^\d{4}-\d{2}-\d{2}$/.test(to ?? '')
    ? { ...filters, to: `${to}T23:59:59.999+03:00` }
    : filters;
}

/** Minutes ahead that count as «ending soon» on the board (C29: call the customer). */
const ENDING_SOON_MINUTES = 120;
const BOARD_LIMIT = 50;

/** The board's parts: each is its own request, shown as soon as it answers. */
export const DASHBOARD_PARTS = Object.freeze([
  'awaitingHandover',
  'active',
  'endingSoon',
  'overdue',
  'openRequests',
]);
const BOARD_FILTERS = {
  awaitingHandover: { status: 'CONFIRMED' },
  active: { status: 'ACTIVE' },
  endingSoon: { status: 'ACTIVE', endingWithinMinutes: ENDING_SOON_MINUTES },
  overdue: { overdue: true },
};

/** Admin operations on the backend (khan-api Full §5, §7, §9, §10). */
export const adminService = {
  /**
   * Today's board, composed from /admin/bookings filters: the backend has no dashboard
   * endpoint (OQ-53). Waiting for handover, ending soon, overdue, plus open technician
   * requests. No dates: a booking has no start time before handover (OQ-47).
   */
  dashboardPart: (part) => {
    if (part === 'openRequests') {
      return http
        .get(endpoints.admin.assignments, {
          params: { page: 1, limit: BOARD_LIMIT, status: 'OPEN' },
        })
        .then((d) => mapAdminAssignments(d).items);
    }
    return http
      .get(endpoints.admin.bookings, {
        params: { page: 1, limit: BOARD_LIMIT, ...BOARD_FILTERS[part] },
      })
      .then((d) => mapAdminBookingList(d).items.map(dashboardEntry));
  },

  /** @param {{ status?: string, deliveryMethod?: string, search?: string, overdue?: boolean, from?: string, to?: string, page?: number, pageSize?: number }} f */
  bookings: ({ page = 1, pageSize = 10, overdue, ...filters } = {}) =>
    http
      .get(endpoints.admin.bookings, {
        params: clean({
          ...withDayRange(filters),
          overdue: overdue ? true : undefined,
          page,
          limit: pageSize,
        }),
      })
      .then((d) => mapAdminBookingList(d, { page, pageSize })),

  booking: (id) => http.get(endpoints.admin.booking(id)).then(mapAdminBooking),

  /** Actions answer with a message or a partial booking: the booking is read again. */
  setDriver: (id, body) =>
    http.patch(endpoints.admin.driver(id), body).then(() => adminService.booking(id)),

  /**
   * Handover (C3, C5, C62, C69, C101): one multipart request. `items` is JSON; photo i
   * belongs to items[i]. A line may swap to another free unit of the same tool.
   * @param {{ items: { bookingItemId: any, toolUnitId?: any, notes?: string, photo: File }[] }} body
   */
  handover: (id, { items }) => {
    const form = new FormData();
    form.append(
      'items',
      JSON.stringify(
        items.map(({ bookingItemId, toolUnitId, notes }) =>
          clean({ bookingItemId, toolUnitId, notes: notes?.trim() || undefined }),
        ),
      ),
    );
    items.forEach((i) => form.append('images', i.photo));
    return http.post(endpoints.admin.handover(id), form).then(() => adminService.booking(id));
  },

  /**
   * Return of one copy (C72, C83): damage, notes, photo; the time only for COLLECTION (the
   * driver's pickup time, C56). The late fee and the refund are the server's.
   * @param {{ itemId: any, damageLevel: string, notes?: string, actualReturnTime?: string, photo: File }} body
   */
  returnItem: (id, { itemId, photo, ...fields }) =>
    http
      .post(endpoints.admin.itemReturn(id, itemId), formData({ ...fields, image: photo }))
      .then(() => adminService.booking(id)),

  /** A copy lost or stolen: the deposit is kept, the unit becomes LOST, no late fee. */
  markLost: (id, { itemId, notes, photo }) =>
    http
      .post(endpoints.admin.itemLost(id, itemId), formData({ notes, image: photo }))
      .then(() => adminService.booking(id)),

  /** @param {string} cancelReason CUSTOMER_REQUEST | TOOL_UNAVAILABLE | DELIVERY_NOT_POSSIBLE */
  cancel: (id, cancelReason) =>
    http.patch(endpoints.admin.cancel(id), { cancelReason }).then(() => adminService.booking(id)),

  noShow: (id) => http.patch(endpoints.admin.noShow(id), {}).then(() => adminService.booking(id)),

  // ── Technician assignments (§7) ──
  /** @param {{ status?: string, technicianId?: string, page?: number, pageSize?: number }} f */
  assignments: ({ page = 1, pageSize = 10, ...filters } = {}) =>
    http
      .get(endpoints.admin.assignments, { params: clean({ ...filters, page, limit: pageSize }) })
      .then((d) => mapAdminAssignments(d, { page, pageSize })),
  assignment: (id) => http.get(endpoints.admin.assignment(id)).then(mapAdminAssignment),
  technicianBalances: () =>
    http.get(endpoints.admin.assignmentBalances).then((d) => mapBalances(d, 'technician')),
  /** Pays every completed unpaid job of the technician, or the chosen ones (C64). */
  payTechnician: ({ technicianId, assignmentIds }) =>
    http.post(endpoints.admin.assignmentPay, clean({ technicianId, assignmentIds })),
  /** After banning a no-show technician, the request goes back to OPEN (C18). */
  reopenAssignment: (id) => http.patch(endpoints.admin.assignmentReopen(id), {}),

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
   * Optional `ownerId` + `ownerCommissionRate` apply to every first unit.
   * @param {{ image: File, unitCodes: string[], ownerId?: number | null, ownerCommissionRate?: number | null } & Record<string, unknown>} body
   */
  createTool: ({ image, unitCodes = [], ownerId = null, ownerCommissionRate = null, ...fields }) =>
    http
      .post(
        endpoints.admin.tools,
        formData({
          ...fields,
          units: JSON.stringify(
            unitCodes.map((code) => ({
              code,
              isOwnedByOwner: Boolean(ownerId),
              ...(ownerId
                ? { ownerId: Number(ownerId), ownerCommissionRate: Number(ownerCommissionRate) }
                : {}),
            })),
          ),
          image,
        }),
      )
      .then(mapAdminTool),
  /** PATCH JSON; the full tool is re-read so the screen shows the server's state. */
  updateTool: (id, body) =>
    http.patch(endpoints.admin.tool(id), body).then(() => adminService.tool(id)),
  deleteTool: (id) => http.delete(endpoints.admin.tool(id)),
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
  /** Code, owner, and commission (the backend refuses a RENTED unit). */
  updateUnit: (unitId, { code, ownerId, ownerCommissionRate }) =>
    http
      .patch(
        endpoints.admin.unit(unitId),
        clean({
          code,
          isOwnedByOwner: Boolean(ownerId),
          ownerId: ownerId || undefined,
          ownerCommissionRate: ownerId ? ownerCommissionRate : undefined,
        }),
      )
      .then((d) => mapUnit(d)),
  /** AVAILABLE | MAINTENANCE | LOST, by hand only (C83, C98); refused while RENTED. */
  setUnitStatus: (unitId, status) =>
    http.patch(endpoints.admin.unitStatus(unitId), { status }).then((d) => mapUnit(d)),
  safetyQr: (toolId) => http.get(endpoints.admin.toolSafetyQr(toolId)).then(mapSafetyQr),

  packages: () => http.get(endpoints.admin.packages).then(mapAdminPackages),
  package: (id) => http.get(endpoints.admin.package(id)).then(mapAdminPackage),
  /**
   * Create: one multipart request with the tools and their quantities. Update: the fields
   * (multipart), then the tool changes one by one (the backend edits tools separately):
   * new tools and changed quantities are POSTed first (OQ-56: the same tool sent again sets
   * its quantity), removals last, so the package never becomes empty.
   * @param {{ id?: number, body: { name, description, hourlyPrice, dailyPrice, tools: { toolId: number, quantity: number }[], image?: File | null }, previousTools?: { toolId: number, quantity: number }[] }} input
   */
  savePackage: async ({ id, body, previousTools = [] }) => {
    const { tools, image, ...fields } = body;
    if (!id) {
      return http
        .post(
          endpoints.admin.packages,
          formData({ ...fields, tools: JSON.stringify(tools), image }),
        )
        .then(mapAdminPackage);
    }
    await http.patch(endpoints.admin.package(id), formData({ ...fields, image }));
    const before = new Map(previousTools.map((t) => [String(t.toolId), t.quantity]));
    const after = new Set(tools.map((t) => String(t.toolId)));
    for (const t of tools.filter((x) => before.get(String(x.toolId)) !== x.quantity)) {
      await http.post(endpoints.admin.packageTools(id), t);
    }
    for (const t of previousTools.filter((x) => !after.has(String(x.toolId)))) {
      await http.delete(endpoints.admin.packageTool(id, t.toolId));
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

  /** @param {{ ownerId?: string, status?: string, page?: number, pageSize?: number }} f */
  earnings: ({ page = 1, pageSize = 10, ...filters } = {}) =>
    http
      .get(endpoints.admin.ownerEarnings, { params: clean({ ...filters, page, limit: pageSize }) })
      .then((d) => mapAdminEarnings(d, { page, pageSize })),
  ownerBalances: () =>
    http.get(endpoints.admin.ownerEarningBalances).then((d) => mapBalances(d, 'owner')),
  /** PENDING → PAID with an OWNER_PAYOUT movement; all of the owner's, or the chosen ones (C59). */
  payOwner: ({ ownerId, earningIds }) =>
    http.post(endpoints.admin.ownerEarningsPay, clean({ ownerId, earningIds })),

  /** @param {{ type?: string, from?: string, to?: string, page?: number, pageSize?: number }} f */
  payments: ({ page = 1, pageSize = 20, ...filters } = {}) =>
    http
      .get(endpoints.admin.payments, {
        params: clean({ ...withDayRange(filters), page, limit: pageSize }),
      })
      .then((d) => mapPayments(d, { page, pageSize })),
  paymentSummary: (filters = {}) =>
    http
      .get(endpoints.admin.paymentSummary, { params: clean(withDayRange(filters)) })
      .then(mapPaymentSummary),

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
