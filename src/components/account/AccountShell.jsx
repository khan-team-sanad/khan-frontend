import { NavLink } from 'react-router-dom';
import { CalendarCheck, UserRound } from 'lucide-react';
import { CUSTOMER_FEATURE_ROLES } from '@/constants/roles';
import { paths } from '@/routes/routePaths';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/utils/cn';

const TABS = [
  { to: paths.accountBookings, label: 'حجوزاتي', icon: CalendarCheck, customerOnly: true },
  { to: paths.accountProfile, label: 'الملف الشخصي', icon: UserRound },
];

/**
 * Account area frame: who is signed in, and tabs between «حجوزاتي» and the profile.
 * «حجوزاتي» is a customer feature (C68): hidden for the admin.
 *
 * @param {{ title: string, children: React.ReactNode, actions?: React.ReactNode }} props
 */
export function AccountShell({ title, children, actions }) {
  const user = useAuthStore((s) => s.user);
  const canBook = CUSTOMER_FEATURE_ROLES.includes(user?.role);
  const initial = (user?.fullName || 'خ').trim().charAt(0);

  return (
    <>
      <div className="relative overflow-hidden border-b border-stone-line/70 bg-white">
        <span
          aria-hidden="true"
          className="bg-diamonds pointer-events-none absolute inset-y-0 end-0 w-1/3 text-teal/[0.07]"
        />
        <div className="container-page relative pt-8">
          <div className="flex flex-wrap items-center gap-4">
            <span
              aria-hidden="true"
              className="arch-soft flex h-16 w-14 items-end justify-center bg-teal-700 pb-2 text-heading text-white shadow-soft"
            >
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-caption text-ink-muted">حسابي</p>
              {/* dir=auto: a Latin name truncates at its own end, not mid-word from the left. */}
              <p dir="auto" className="truncate text-start text-heading">
                {user?.fullName || 'مرحباً بك'}
              </p>
              <p className="text-caption font-normal text-ink-muted">
                <bdi className="ltr-nums">{user?.phone}</bdi>
              </p>
            </div>
            {/* Phones: the actions take their own line so the name keeps the row. */}
            {actions ? <div className="w-full sm:w-auto">{actions}</div> : null}
          </div>
          <nav aria-label="أقسام الحساب" className="mt-6 flex gap-1 overflow-x-auto">
            {TABS.filter((t) => canBook || !t.customerOnly).map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'relative inline-flex items-center gap-2 px-4 pb-3 pt-2 font-semibold no-underline transition hover:no-underline',
                    "after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-full after:content-['']",
                    isActive
                      ? 'text-teal-700 after:bg-teal-700'
                      : 'text-ink-muted after:bg-transparent hover:text-ink',
                  )
                }
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
      <div className="container-page py-8">
        <h1 className="sr-only">{title}</h1>
        {children}
      </div>
    </>
  );
}
