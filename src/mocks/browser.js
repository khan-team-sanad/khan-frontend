import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';
import { API } from './handlers/respond';
import { selectHandlers } from './domains';

/**
 * Starts the mock server (P10.3).
 *
 * @param {{ domains?: string[] | null }} [options] domains to mock; `null` (default) mocks all.
 *   Requests of the other domains pass through to the real backend.
 */
export function startMockServer({ domains = null } = {}) {
  const worker = setupWorker(...selectHandlers(handlers, domains));
  const fullMock = domains === null;
  return worker.start({
    quiet: true,
    onUnhandledRequest(request, print) {
      // Full mock mode: an API call without a handler is a gap in the mocks, so report it.
      // Partial mode: unmocked domains are meant to reach the backend.
      if (!fullMock) return;
      const url = new URL(request.url);
      if (url.origin === window.location.origin && url.pathname.startsWith(API)) print.warning();
    },
  });
}
