import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import {
  mapOpenRequests,
  mapOwnerEarnings,
  mapOwnerUnits,
  mapVisit,
  mapVisits,
} from '@/api/mappers/roles';

/** Technician (docs/api-contract.md §3.4). There is deliberately no cancel call (C18). */
export const technicianService = {
  openRequests: () => http.get(endpoints.technician.openRequests).then(mapOpenRequests),
  accept: (id) => http.post(endpoints.technician.accept(id)).then(mapVisit),
  /** @param {{ scope: 'UPCOMING' | 'PAST', page?: number }} params */
  visits: (params) => http.get(endpoints.technician.visits, { params }).then(mapVisits),
  visit: (id) => http.get(endpoints.technician.visit(id)).then(mapVisit),
  complete: (id) => http.post(endpoints.technician.complete(id)).then(mapVisit),
};

/** Owner (docs/api-contract.md §3.5). */
export const ownerService = {
  units: () => http.get(endpoints.owner.units).then(mapOwnerUnits),
  earnings: () => http.get(endpoints.owner.earnings).then(mapOwnerEarnings),
};
