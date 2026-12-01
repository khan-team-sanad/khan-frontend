import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { catalogService } from '@/services/catalog.service';
import { appConfig } from '@/config/appConfig';

/** Catalog data changes rarely; avoid refetching it on every focus. */
const CATALOG_STALE_MS = 5 * 60_000;

/** GET /config/public (R13: backend env values the UI may display, e.g. consultPhone). */
export function useConfigPublic() {
  return useQuery({
    queryKey: qk.configPublic,
    queryFn: catalogService.getConfigPublic,
    staleTime: 30 * 60_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: qk.categories,
    queryFn: catalogService.getCategories,
    staleTime: CATALOG_STALE_MS,
  });
}

/**
 * Paged tool list (G3). The previous page stays on screen while the next loads.
 * @param {{ q?: string, categoryId?: string, page?: number, pageSize?: number }} filters
 */
export function useTools(filters) {
  const normalized = {
    q: filters.q?.trim() || undefined,
    categoryId: filters.categoryId || undefined,
    page: filters.page ?? 1,
    pageSize: filters.pageSize ?? appConfig.pageSize,
  };
  return useQuery({
    queryKey: qk.tools(normalized),
    queryFn: ({ signal }) => catalogService.getTools(normalized, { signal }),
    placeholderData: keepPreviousData,
    staleTime: CATALOG_STALE_MS,
  });
}

export function useTool(id) {
  return useQuery({
    queryKey: qk.tool(String(id)),
    queryFn: () => catalogService.getTool(id),
    enabled: id !== undefined && id !== null && id !== '',
    staleTime: CATALOG_STALE_MS,
  });
}

/** @param {{ page?: number, pageSize?: number }} [filters] */
export function usePackages(filters = {}) {
  const normalized = { page: filters.page ?? 1, pageSize: filters.pageSize ?? appConfig.pageSize };
  return useQuery({
    queryKey: qk.packages(normalized),
    queryFn: () => catalogService.getPackages(normalized),
    placeholderData: keepPreviousData,
    staleTime: CATALOG_STALE_MS,
  });
}

export function usePackage(id) {
  return useQuery({
    queryKey: qk.package(String(id)),
    queryFn: () => catalogService.getPackage(id),
    enabled: id !== undefined && id !== null && id !== '',
    staleTime: CATALOG_STALE_MS,
  });
}

/**
 * Category id → name, for labels on cards and breadcrumbs. Empty until loaded; callers
 * simply omit the label meanwhile.
 * @returns {Record<string, string>}
 */
export function useCategoryNames() {
  const { data } = useCategories();
  return useMemo(() => Object.fromEntries((data ?? []).map((c) => [String(c.id), c.name])), [data]);
}
