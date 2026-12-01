import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { renderWithProviders } from '../../tests/renderWithProviders';
import { useAuthStore } from '@/store/authStore';
import { CUSTOMER_FEATURE_ROLES, ROLES } from '@/constants/roles';
import { RoleRoute } from './RoleRoute';
import { ProtectedRoute } from './ProtectedRoute';
import { loginWithNext, paths } from './routePaths';

function LoginProbe() {
  const location = useLocation();
  return <p data-testid="login">{`${location.pathname}${location.search}`}</p>;
}

const extraRoutes = [
  { path: paths.login, element: <LoginProbe /> },
  { path: paths.forbidden, element: <p>403</p> },
];

const signInAs = (role) =>
  useAuthStore
    .getState()
    .setSession({ token: 't', user: { id: 1, phone: '0911111111', fullName: null, role } });

describe('ProtectedRoute', () => {
  it('sends visitors to /login?next=<path>', () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>secret</p>
      </ProtectedRoute>,
      { route: '/account/bookings?tab=past', path: '/account/bookings', routes: extraRoutes },
    );
    expect(screen.getByTestId('login').textContent).toBe(
      `/login?next=${encodeURIComponent('/account/bookings?tab=past')}`,
    );
  });
});

describe('RoleRoute (C68, P2 acceptance 7)', () => {
  it.each(CUSTOMER_FEATURE_ROLES)('%s can reach customer pages', (role) => {
    signInAs(role);
    renderWithProviders(
      <RoleRoute roles={CUSTOMER_FEATURE_ROLES}>
        <p>حجوزاتي</p>
      </RoleRoute>,
      { route: paths.accountBookings, path: paths.accountBookings, routes: extraRoutes },
    );
    expect(screen.getByText('حجوزاتي')).toBeTruthy();
  });

  it.each([
    [paths.admin, [ROLES.ADMIN]],
    [paths.technicianRequests, [ROLES.TECHNICIAN]],
    [paths.owner, [ROLES.OWNER]],
  ])('a customer gets 403 at %s', (route, roles) => {
    signInAs(ROLES.CUSTOMER);
    renderWithProviders(
      <RoleRoute roles={roles}>
        <p>dashboard</p>
      </RoleRoute>,
      { route, path: route, routes: extraRoutes },
    );
    expect(screen.getByText('403')).toBeTruthy();
    expect(screen.queryByText('dashboard')).toBeNull();
  });

  it('asks visitors to sign in before checking the role', () => {
    renderWithProviders(
      <RoleRoute roles={[ROLES.ADMIN]}>
        <p>dashboard</p>
      </RoleRoute>,
      { route: paths.admin, path: paths.admin, routes: extraRoutes },
    );
    expect(screen.getByTestId('login').textContent).toBe(
      `/login?next=${encodeURIComponent('/admin')}`,
    );
  });
});

describe('routePaths', () => {
  it('builds paths and keeps route patterns', () => {
    expect(paths.tool(5)).toBe('/tools/5');
    expect(paths.tool()).toBe('/tools/:id');
    expect(paths.bookingConfirmed('KH 1')).toBe('/booking/KH%201/confirmed');
    expect(loginWithNext('/cart')).toBe('/login?next=%2Fcart');
    expect(loginWithNext(paths.login)).toBe('/login');
  });
});
