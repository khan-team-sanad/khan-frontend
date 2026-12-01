import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { loginWithNext } from './routePaths';

/**
 * Requires a signed-in user; otherwise sends them to /login?next=<current path>.
 * Hiding a route is not security (R10): the server still enforces access.
 */
export function ProtectedRoute({ children }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) {
    const next = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={loginWithNext(next)} replace />;
  }
  return children ?? <Outlet />;
}
