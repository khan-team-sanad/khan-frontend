import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { ROLES } from '@/constants/roles';
import { paths } from '@/routes/routePaths';
import { useAuthStore } from '@/store/authStore';
import { renderWithProviders } from '../../../tests/renderWithProviders';
import { Header } from './Header';
import { mainNav } from './navigation';

const labels = (role) => mainNav(role).map((item) => item.label);

describe('mainNav', () => {
  it('gives visitors the public links, starting with «الرئيسية»', () => {
    expect(labels(undefined)).toEqual(['الرئيسية', 'الأدوات', 'الباقات', 'من نحن']);
  });

  it.each([ROLES.CUSTOMER, ROLES.OWNER, ROLES.TECHNICIAN])(
    'adds «حجوزاتي» after «الباقات» for %s (C68)',
    (role) => {
      expect(labels(role)).toEqual(['الرئيسية', 'الأدوات', 'الباقات', 'حجوزاتي', 'من نحن']);
    },
  );

  it('does not give «حجوزاتي» to the admin', () => {
    expect(labels(ROLES.ADMIN)).not.toContain('حجوزاتي');
  });
});

describe('Header navigation', () => {
  const nav = () => within(screen.getByRole('navigation', { name: 'القائمة الرئيسية' }));

  it('marks «الرئيسية» active only on the home page', () => {
    renderWithProviders(<Header />, { route: paths.tools });
    expect(nav().getByRole('link', { name: 'الرئيسية' }).getAttribute('aria-current')).toBeNull();
    expect(nav().getByRole('link', { name: 'الأدوات' }).getAttribute('aria-current')).toBe('page');
  });

  it('shows «حجوزاتي» to a signed-in customer, and «حسابي» opens the profile', () => {
    useAuthStore.setState({
      token: 't',
      user: { id: 2, phone: '0911111111', fullName: 'سامر', role: ROLES.CUSTOMER },
    });
    renderWithProviders(<Header />, { route: paths.home });
    expect(nav().getByRole('link', { name: 'حجوزاتي' }).getAttribute('href')).toBe(
      paths.accountBookings,
    );
    expect(screen.getByRole('link', { name: 'حسابي' }).getAttribute('href')).toBe(
      paths.accountProfile,
    );
  });
});
