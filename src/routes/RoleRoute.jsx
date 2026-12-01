import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { ProtectedRoute } from './ProtectedRoute';
import { paths } from './routePaths';

/**
 * Requires a signed-in user whose role is in `roles`; otherwise shows /403.
 * Customer features accept CUSTOMER, OWNER and TECHNICIAN (C68): pass CUSTOMER_FEATURE_ROLES.
 *
 * @param {{ roles: readonly string[], children?: React.ReactNode }} props
 */
export function RoleRoute({ roles, children }) {
  const role = useAuthStore((s) => s.user?.role);
  return (
    <ProtectedRoute>
      {roles.includes(role) ? (children ?? <Outlet />) : <Navigate to={paths.forbidden} replace />}
    </ProtectedRoute>
  );
}
