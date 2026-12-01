import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Menu } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useLogout } from '@/hooks/mutations/useAuthMutations';
import { ROLES } from '@/constants/roles';
import { paths } from '@/routes/routePaths';
import { IconButton } from '@/components/ui/IconButton';
import { Button } from '@/components/ui/Button';
import { Logo } from './Logo';

/** Top bar of the dashboard: menu toggle (narrow screens), user, link to the shop, logout. */
export function DashboardHeader({ title, onOpenMenu }) {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const signOut = () => {
    logout();
    navigate(paths.home, { replace: true });
  };
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-stone-line bg-white px-4">
      <IconButton
        className="lg:hidden"
        label="فتح القائمة"
        icon={<Menu className="h-6 w-6" />}
        onClick={onOpenMenu}
      />
      <Link
        to={paths.home}
        className="no-underline hover:no-underline"
        aria-label="خان: الصفحة الرئيسية"
      >
        <Logo variant="mark" />
      </Link>
      <p className="text-body font-bold">{title}</p>
      <div className="ms-auto flex items-center gap-3">
        {user ? (
          <span className="hidden text-caption text-ink-muted sm:inline">
            {user.fullName || user.phone} · {ROLES.label(user.role)}
          </span>
        ) : null}
        <Button to={paths.home} variant="quiet" size="sm" className="hidden sm:inline-flex">
          المتجر
        </Button>
        <IconButton label="تسجيل الخروج" icon={<LogOut className="h-5 w-5" />} onClick={signOut} />
      </div>
    </header>
  );
}
