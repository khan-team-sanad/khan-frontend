import { Link, NavLink } from 'react-router-dom';
import { m } from 'framer-motion';
import { Menu, UserRound } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { paths } from '@/routes/routePaths';
import { cn } from '@/utils/cn';
import { IconButton } from '@/components/ui/IconButton';
import { Button } from '@/components/ui/Button';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { CartIndicator } from './CartIndicator';
import { ROLE_HOME, mainNav } from './navigation';

const navLinkClass = ({ isActive }) =>
  cn(
    'relative whitespace-nowrap rounded-control px-3 py-2 font-semibold no-underline transition hover:no-underline',
    isActive ? 'text-teal-700' : 'text-ink hover:bg-stone hover:text-teal-700',
  );

/** Public header. `actions` is a slot for later phases (e.g. CartIndicator in P4). */
export function Header({ actions }) {
  const user = useAuthStore((s) => s.user);
  const setMobileMenuOpen = useUiStore((s) => s.setMobileMenuOpen);
  const roleHome = user ? ROLE_HOME[user.role] : null;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-line/70 bg-white/90 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only-focusable absolute start-2 top-2 z-50 rounded-control bg-white px-4 py-2 shadow"
      >
        تخطَّ إلى المحتوى
      </a>
      {/* From lg: three columns (brand | links centred | actions); below: one row + menu. */}
      <div className="container-page flex h-16 min-w-0 items-center gap-2 sm:gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <IconButton
            className="lg:hidden"
            size="sm"
            label="فتح القائمة"
            icon={<Menu className="h-5 w-5" />}
            onClick={() => setMobileMenuOpen(true)}
          />
          <Link
            to={paths.home}
            className="min-w-0 no-underline hover:no-underline"
            aria-label="خان: الصفحة الرئيسية"
          >
            <Logo variant="mark" animated className="h-9 sm:hidden" />
            <Logo variant="horizontal" animated className="hidden h-12 sm:block" />
          </Link>
        </div>
        <nav aria-label="القائمة الرئيسية" className="hidden items-center gap-1 lg:flex">
          {mainNav(user?.role).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive ? (
                    // One shared underline that slides from the old link to the new one.
                    <m.span
                      layoutId="header-nav-underline"
                      aria-hidden="true"
                      className="absolute inset-x-3 -bottom-[13px] h-[3px] rounded-full bg-teal-700"
                      transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                    />
                  ) : null}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:justify-self-end">
          {actions}
          <CartIndicator />
          {user ? (
            <>
              {roleHome ? (
                <Button
                  to={roleHome.to}
                  variant="quiet"
                  size="sm"
                  className="hidden whitespace-nowrap lg:inline-flex"
                >
                  {roleHome.label}
                </Button>
              ) : null}
              <Button
                to={paths.accountProfile}
                variant="quiet"
                size="sm"
                className="px-2 sm:px-3"
                startIcon={<UserRound className="h-4 w-4" aria-hidden="true" />}
                aria-label="حسابي"
              >
                <span className="hidden sm:inline">حسابي</span>
              </Button>
            </>
          ) : (
            <>
              <Button to={paths.login} variant="quiet" size="sm" className="px-2 sm:px-3">
                دخول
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
