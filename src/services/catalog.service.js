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

  /**
   * The backend names the filters `search` and `limit` (khan-api, P10).
   * @param {{ q?: string, categoryId?: string|number, page?: number, pageSize?: number }} filters
   */
  getTools: ({ q, categoryId, page, pageSize } = {}, { signal } = {}) =>
    http
      .get(endpoints.tools, {
        params: cleanParams({ search: q, categoryId, page, limit: pageSize }),
        signal,
      })
      .then((data) => mapToolList(data, { page, pageSize })),

  getTool: (id) => http.get(endpoints.tool(id)).then(mapToolDetails),

  /**
   * The backend sends every package at once; the mapper cuts the requested page.
   * @param {{ page?: number, pageSize?: number }} filters
   */
  getPackages: ({ page, pageSize } = {}) =>
    http.get(endpoints.packages).then((data) => mapPackageList(data, { page, pageSize })),

  getPackage: (id) => http.get(endpoints.package(id)).then(mapPackage),
};
