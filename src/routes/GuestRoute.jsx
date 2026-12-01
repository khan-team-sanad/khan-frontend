import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { postLoginPath } from './landing';

/**
 * Auth screens are for visitors: a signed-in user is sent on, to ?next= (or the `next`
 * carried through the registration steps) or to their landing page.
 */
export function GuestRoute({ children }) {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const [params] = useSearchParams();
  const location = useLocation();
  if (token && user) {
    const next = params.get('next') ?? location.state?.next ?? null;
    return <Navigate to={postLoginPath(next, user.role)} replace />;
  }
  return children ?? <Outlet />;
}
