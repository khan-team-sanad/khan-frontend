import { QueryClient } from '@tanstack/react-query';

const NO_RETRY_STATUSES = new Set([400, 401, 403, 404, 409, 422, 429]);

/** Retry only transient failures (network/5xx), at most twice. */
export function shouldRetry(failureCount, error) {
  if (failureCount >= 2) return false;
  const status = error?.status;
  return !NO_RETRY_STATUSES.has(status);
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: shouldRetry,
        refetchOnWindowFocus: true,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const queryClient = createQueryClient();
