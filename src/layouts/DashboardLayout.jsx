import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { DASHBOARD_NAV, visibleNav } from '@/components/layout/navigation';
import { DashboardHeader } from '@/components/layout/DashboardHeader';
import { Sidebar } from '@/components/layout/Sidebar';
import { Drawer } from '@/components/ui/Drawer';

/**
 * One dashboard layout for admin, technician and owner (P1.12); the menu comes from the
 * role config. Works from ~360 px: sidebar drawers below lg, sticky rail from lg up.
 *
 * @param {{ role?: string }} props `role` overrides the signed-in role (used by /dev/ui).
 */
export function DashboardLayout({ role: roleProp }) {
  const sessionRole = useAuthStore((s) => s.user?.role);
  const role = roleProp ?? sessionRole;
  const config = visibleNav(DASHBOARD_NAV[role]);
  const open = useUiStore((s) => s.sidebarOpen);
  const setOpen = useUiStore((s) => s.setSidebarOpen);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, setOpen]);

  if (!config) return null;

  return (
    <div className="min-h-screen bg-stone">
      <DashboardHeader title={config.title} onOpenMenu={() => setOpen(true)} />
      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto bg-ink p-4 lg:block">
          <span
            aria-hidden="true"
            className="bg-diamonds pointer-events-none absolute inset-0 text-teal/[0.06]"
          />
          <div className="relative">
            <Sidebar config={config} />
          </div>
        </aside>
        <Drawer open={open} onClose={() => setOpen(false)} title={config.title}>
          <div className="-m-4 min-h-full bg-ink p-4">
            <Sidebar config={config} />
          </div>
        </Drawer>
        <main
          id="main"
          tabIndex={-1}
          className="min-w-0 max-w-full flex-1 overflow-x-hidden p-3 outline-none sm:p-4 lg:p-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
