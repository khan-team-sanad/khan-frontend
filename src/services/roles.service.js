import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import {
  mapEarningList,
  mapOpenRequests,
  mapOwnerSummary,
  mapPayoutList,
  mapTechnicianSummary,
  mapVisit,
  mapVisits,
} from '@/api/mappers/roles';

/** Which of the technician's jobs each tab lists (the backend filters by status). */
const VISIT_SCOPE_STATUS = { UPCOMING: 'ACCEPTED', PAST: 'COMPLETED' };

/**
 * Technician (khan-api Full, 2026-12-03). Requests show 30 minutes after confirmation
 * (C100, filtered by the server); the first to accept wins (C1). There is deliberately no
 * cancel call (C18).
 */
export const technicianService = {
  openRequests: () =>
    http
      .get(endpoints.technician.openRequests, { params: { page: 1, limit: 50 } })
      .then(mapOpenRequests),
  accept: (id) => http.patch(endpoints.technician.accept(id), {}).then(mapVisit),
  /** @param {{ scope: 'UPCOMING' | 'PAST', page?: number, pageSize?: number }} params */
  visits: ({ scope, page = 1, pageSize = 10 }) =>
    http
      .get(endpoints.technician.visits, {
        params: { page, limit: pageSize, status: VISIT_SCOPE_STATUS[scope] },
      })
      .then((d) => mapVisits(d, { page, pageSize })),
  visit: (id) => http.get(endpoints.technician.visit(id)).then(mapVisit),
  complete: (id) => http.patch(endpoints.technician.complete(id), {}).then(mapVisit),
  summary: () => http.get(endpoints.technician.summary).then(mapTechnicianSummary),
  /** @param {{ page?: number, pageSize?: number }} [params] */
  payouts: ({ page = 1, pageSize = 20 } = {}) =>
    http
      .get(endpoints.technician.payouts, { params: { page, limit: pageSize } })
      .then((d) => mapPayoutList(d, { page, pageSize })),
};

/** Owner (khan-api Full, 2026-12-03): earnings and their summary (C59–C62). */
export const ownerService = {
  /** @param {{ status?: string, page?: number, pageSize?: number }} [params] */
  earnings: ({ status, page = 1, pageSize = 50 } = {}) =>
    http
      .get(endpoints.owner.earnings, {
        params: { page, limit: pageSize, ...(status ? { status } : {}) },
      })
      .then((d) => mapEarningList(d, { page, pageSize })),
  summary: () => http.get(endpoints.owner.summary).then(mapOwnerSummary),
  /** @param {{ page?: number, pageSize?: number }} [params] */
  payouts: ({ page = 1, pageSize = 20 } = {}) =>
    http
      .get(endpoints.owner.payouts, { params: { page, limit: pageSize } })
      .then((d) => mapPayoutList(d, { page, pageSize })),
};
