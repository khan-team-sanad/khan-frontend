import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useLogout } from '@/hooks/mutations/useAuthMutations';
import { useUiStore } from '@/store/uiStore';
import { paths } from '@/routes/routePaths';
import { CUSTOMER_FEATURE_ROLES } from '@/constants/roles';
import { cn } from '@/utils/cn';
import { Drawer } from '@/components/ui/Drawer';
import { PUBLIC_NAV, ROLE_HOME } from './navigation';

const itemClass = ({ isActive }) =>
  cn(
    'block rounded-control px-3 py-3 font-semibold text-ink no-underline hover:bg-stone hover:no-underline',
    isActive && 'bg-teal-50 text-teal-700',
  );

/** Navigation drawer for narrow screens (from 360 px, §5.6). */
export function MobileMenu() {
  const open = useUiStore((s) => s.mobileMenuOpen);
  const setOpen = useUiStore((s) => s.setMobileMenuOpen);
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const location = useLocation();
  const roleHome = user ? ROLE_HOME[user.role] : null;

  // Close after navigating.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, setOpen]);

  return (
    <Drawer open={open} onClose={() => setOpen(false)} title="القائمة">
      <nav aria-label="القائمة الرئيسية">
        <ul className="space-y-1">
          {PUBLIC_NAV.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} className={itemClass}>
                {item.label}
              </NavLink>
            </li>
          ))}
          {user ? (
            <>
              {CUSTOMER_FEATURE_ROLES.includes(user.role) ? (
                <li>
                  <NavLink to={paths.accountBookings} className={itemClass}>
                    حجوزاتي
                  </NavLink>
                </li>
              ) : null}
              <li>
                <NavLink to={paths.accountProfile} className={itemClass}>
                  الملف الشخصي
                </NavLink>
              </li>
              {roleHome ? (
                <li>
                  <NavLink to={roleHome.to} className={itemClass}>
                    {roleHome.label}
                  </NavLink>
                </li>
              ) : null}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate(paths.home, { replace: true });
                  }}
                  className="block w-full rounded-control px-3 py-3 text-start font-semibold text-status-danger hover:bg-stone"
                >
                  تسجيل الخروج
                </button>
              </li>
            </>
          ) : (
            <li>
              <NavLink to={paths.login} className={itemClass}>
                تسجيل الدخول
              </NavLink>
            </li>
          )}
        </ul>
      </nav>
    </Drawer>
  );
}
