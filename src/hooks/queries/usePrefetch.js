import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { appConfig } from '@/config/appConfig';
import { catalogService } from '@/services/catalog.service';
import { loadPackagePage, loadToolPage } from '@/routes/preload';

/** Fresh enough to skip a second request when the click follows the hover. */
const PREFETCH_STALE_MS = 30_000;

/**
 * Handlers that start loading a page's code and data the moment the user shows intent
 * (pointer over, keyboard focus, finger down), before the click. Errors are ignored here:
 * the page itself loads again and shows them.
 * @param {() => void} start
 */
function intent(start) {
  return { onMouseEnter: start, onFocus: start, onTouchStart: start };
}

export function usePrefetchTool() {
  const queryClient = useQueryClient();
  return useCallback(
    (id) =>
      intent(() => {
        loadToolPage().catch(() => {});
        queryClient.prefetchQuery({
          queryKey: qk.tool(String(id)),
          queryFn: () => catalogService.getTool(id),
          staleTime: Math.min(PREFETCH_STALE_MS, appConfig.polling.toolAvailability),
        });
      }),
    [queryClient],
  );
}

export function usePrefetchPackage() {
  const queryClient = useQueryClient();
  return useCallback(
    (id) =>
      intent(() => {
        loadPackagePage().catch(() => {});
        queryClient.prefetchQuery({
          queryKey: qk.package(String(id)),
          queryFn: () => catalogService.getPackage(id),
          staleTime: PREFETCH_STALE_MS,
        });
      }),
    [queryClient],
  );
}
