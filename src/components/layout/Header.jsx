import { Link, NavLink } from 'react-router-dom';
import { Menu, UserRound } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { paths } from '@/routes/routePaths';
import { CUSTOMER_FEATURE_ROLES } from '@/constants/roles';
import { cn } from '@/utils/cn';
import { IconButton } from '@/components/ui/IconButton';
import { Button } from '@/components/ui/Button';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { CartIndicator } from './CartIndicator';
import { PUBLIC_NAV, ROLE_HOME } from './navigation';

const navLinkClass = ({ isActive }) =>
  cn(
    'relative rounded-control px-3 py-2 font-semibold no-underline transition hover:no-underline',
    "after:absolute after:inset-x-3 after:-bottom-[13px] after:h-[3px] after:rounded-full after:bg-teal-700 after:transition-opacity after:content-['']",
    isActive
      ? 'text-teal-700 after:opacity-100'
      : 'text-ink after:opacity-0 hover:bg-stone hover:text-teal-700',
  );

/** Public header. `actions` is a slot for later phases (e.g. CartIndicator in P4). */
export function Header({ actions }) {
  const user = useAuthStore((s) => s.user);
  const setMobileMenuOpen = useUiStore((s) => s.setMobileMenuOpen);
  const roleHome = user ? ROLE_HOME[user.role] : null;
  const canBook = CUSTOMER_FEATURE_ROLES.includes(user?.role);

  return (
    <header className="sticky top-0 z-40 border-b border-stone-line/70 bg-white/90 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only-focusable absolute start-2 top-2 z-50 rounded-control bg-white px-4 py-2 shadow"
      >
        تخطَّ إلى المحتوى
      </a>
      {/* Desktop: three columns (brand | links centred | actions); narrow: one row. */}
      <div className="container-page flex h-16 items-center gap-3 md:grid md:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-3">
          <IconButton
            className="md:hidden"
            label="فتح القائمة"
            icon={<Menu className="h-6 w-6" />}
            onClick={() => setMobileMenuOpen(true)}
          />
          <Link
            to={paths.home}
            className="no-underline hover:no-underline"
            aria-label="خان: الصفحة الرئيسية"
          >
            <Logo variant="horizontal" className="h-10" />
          </Link>
        </div>
        <nav aria-label="القائمة الرئيسية" className="hidden items-center gap-1 md:flex">
          {PUBLIC_NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2 md:justify-self-end">
          {actions}
          <CartIndicator />
          {user ? (
            <>
              {roleHome ? (
                <Button
                  to={roleHome.to}
                  variant="quiet"
                  size="sm"
                  className="hidden md:inline-flex"
                >
                  {roleHome.label}
                </Button>
              ) : null}
              <Button
                to={canBook ? paths.accountBookings : paths.accountProfile}
                variant="quiet"
                size="sm"
                startIcon={<UserRound className="h-4 w-4" aria-hidden="true" />}
              >
                حسابي
              </Button>
            </>
          ) : (
            <>
              <Button to={paths.login} variant="quiet" size="sm">
                تسجيل الدخول
              </Button>
              <Button
                to={paths.register}
                variant="secondary"
                size="sm"
                className="hidden sm:inline-flex"
              >
                إنشاء حساب
              </Button>
            </>
          )}
        </div>
      </div>
      <MobileMenu />
    </header>
  );
}
