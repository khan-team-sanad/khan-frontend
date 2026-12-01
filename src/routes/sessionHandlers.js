import { setSessionHandlers } from '@/api/client';
import { ERROR_MESSAGES } from '@/api/errors';
import { toast } from '@/store/uiStore';
import { loginWithNext } from './routePaths';

/**
 * Wires the API client's session events to the router and cache (§5.2, P2.8):
 * - 401 (expired session): clear cache, go to /login?next=<current path>.
 * - 403 USER_BANNED: clear cache, show "تم إيقاف هذا الحساب", go to /login (C43).
 * The client has already cleared authStore.
 *
 * @param {{ state: { location: { pathname: string, search: string } }, navigate: Function }} router
 * @param {import('@tanstack/react-query').QueryClient} queryClient
 */
export function installSessionHandlers(router, queryClient) {
  setSessionHandlers({
    onSessionEnded: ({ reason }) => {
      queryClient.clear();
      const { pathname, search } = router.state.location;
      if (reason === 'banned') {
        toast.error(ERROR_MESSAGES.USER_BANNED);
        router.navigate(loginWithNext(null), { replace: true });
        return;
      }
      toast.info(ERROR_MESSAGES.UNAUTHORIZED);
      router.navigate(loginWithNext(`${pathname}${search}`), { replace: true });
    },
  });
}
