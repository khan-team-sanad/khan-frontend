import { useMemo } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { catalogService } from '@/services/catalog.service';
import { appConfig } from '@/config/appConfig';

/**
 * The item with this id from any list already in the cache (the catalog, the home page),
 * so a detail page opens at once with what the list showed while the rest loads.
 */
function fromLists(queryClient, prefix, id) {
  for (const [, data] of queryClient.getQueriesData({ queryKey: [prefix] })) {
    const hit = data?.items?.find((x) => String(x.id) === String(id));
    if (hit) return hit;
  }
  return undefined;
}

/**
 * A tool card shaped as details, marked `preview`: the page shows the card's fields and
 * placeholders for the rest (description, video, packages) until the full tool arrives.
 */
function toolPreview(card) {
  return {
    ...card,
    images: card.imageUrl ? [{ id: 'preview', url: card.imageUrl, isPrimary: true }] : [],
    description: null,
    protectionFee: null,
    safetyVideoUrl: null,
    consultPhone: null,
    packages: [],
    preview: true,
  };
}

/** Catalog data changes rarely; avoid refetching it on every focus. */
const CATALOG_STALE_MS = 5 * 60_000;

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
    // The cards carry the status now (OQ-37), which changes as copies are held and freed.
    staleTime: appConfig.polling.toolAvailability,
    refetchInterval: appConfig.polling.toolAvailability,
  });
}

export function useTool(id) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: qk.tool(String(id)),
    queryFn: () => catalogService.getTool(id),
    placeholderData: () => {
      const card = fromLists(queryClient, 'tools', id);
      return card ? toolPreview(card) : undefined;
    },
    enabled: id !== undefined && id !== null && id !== '',
    staleTime: appConfig.polling.toolAvailability,
    refetchInterval: appConfig.polling.toolAvailability,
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
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: qk.package(String(id)),
    queryFn: () => catalogService.getPackage(id),
    // The list sends whole packages, so the page is complete from it.
    placeholderData: () => fromLists(queryClient, 'packages', id),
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
