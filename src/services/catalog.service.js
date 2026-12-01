import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import {
  mapCategories,
  mapConfigPublic,
  mapPackage,
  mapPackageList,
  mapToolDetails,
  mapToolList,
} from '@/api/mappers/catalog';

/** Drops empty filter values so the URL stays clean (q='' means "no search"). */
function cleanParams(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  );
}

/** Public configuration and catalog (docs/api-contract.md §3.2). */
export const catalogService = {
  getConfigPublic: () => http.get(endpoints.configPublic).then(mapConfigPublic),

  getCategories: () => http.get(endpoints.categories).then(mapCategories),

  /** @param {{ q?: string, categoryId?: string|number, page?: number, pageSize?: number }} filters */
  getTools: (filters = {}, { signal } = {}) =>
    http.get(endpoints.tools, { params: cleanParams(filters), signal }).then(mapToolList),

  getTool: (id) => http.get(endpoints.tool(id)).then(mapToolDetails),

  /** @param {{ page?: number, pageSize?: number }} filters */
  getPackages: (filters = {}) =>
    http.get(endpoints.packages, { params: cleanParams(filters) }).then(mapPackageList),

  getPackage: (id) => http.get(endpoints.package(id)).then(mapPackage),
};
