import {
  Banknote,
  CalendarCheck,
  ClipboardList,
  FolderTree,
  Gauge,
  Layers,
  ListChecks,
  Receipt,
  Settings,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { CUSTOMER_FEATURE_ROLES, ROLES } from '@/constants/roles';
import { paths } from '@/routes/routePaths';

/** Public links (header, footer, mobile menu). `end`: active only on the exact path. */
export const PUBLIC_NAV = Object.freeze([
  { to: paths.home, label: 'الرئيسية', end: true },
  { to: paths.tools, label: 'الأدوات' },
  { to: paths.packages, label: 'الباقات' },
  { to: paths.about, label: 'من نحن' },
]);

const MY_BOOKINGS_LINK = Object.freeze({ to: paths.accountBookings, label: 'حجوزاتي' });

/**
 * Main navigation for the current user: the public links, plus «حجوزاتي» after «الباقات»
 * for roles that use customer features (C68). Visitors and admins do not get it.
 *
 * @param {string | undefined} role
 */
export function mainNav(role) {
  if (!CUSTOMER_FEATURE_ROLES.includes(role)) return PUBLIC_NAV;
  const at = PUBLIC_NAV.findIndex((item) => item.to === paths.packages) + 1;
  return [...PUBLIC_NAV.slice(0, at), MY_BOOKINGS_LINK, ...PUBLIC_NAV.slice(at)];
}

/** Links to a role's own area, shown in the account menu (C68: they also use customer features). */
const ROLE_HOME_LINKS = {
  [ROLES.ADMIN]: { to: paths.admin, label: 'لوحة الإدارة', builtIn: 'P6' },
  [ROLES.TECHNICIAN]: { to: paths.technicianRequests, label: 'لوحة الفني', builtIn: 'P8' },
  [ROLES.OWNER]: { to: paths.owner, label: 'أدواتي وأرباحي', builtIn: 'P8' },
};

/** Phases whose dashboards exist. A link appears only once its page is built (no links to 404). */
export const BUILT_PHASES = new Set(['P6', 'P7', 'P8']);

export const ROLE_HOME = Object.freeze(
  Object.fromEntries(
    Object.entries(ROLE_HOME_LINKS).filter(([, link]) => BUILT_PHASES.has(link.builtIn)),
  ),
);

/**
 * Dashboard sidebar per role (P1.12): DashboardLayout is one component; its menu comes from here.
 * `end: true` marks links that must match exactly (index routes).
 */
export const DASHBOARD_NAV = Object.freeze({
  [ROLES.ADMIN]: {
    title: 'لوحة الإدارة',
    groups: [
      {
        label: 'العمليات',
        items: [
          { to: paths.admin, label: 'لوحة اليوم', icon: Gauge, end: true },
          { to: paths.adminBookings, label: 'الحجوزات', icon: CalendarCheck },
          { to: paths.adminTechRequests, label: 'طلبات الفني', icon: Wrench },
        ],
      },
      {
        label: 'الكتالوج',
        items: [
          { to: paths.adminTools, label: 'الأدوات والقطع', icon: ClipboardList, phase: 'P7' },
          { to: paths.adminPackages, label: 'الباقات', icon: Layers, phase: 'P7' },
          { to: paths.adminCategories, label: 'الأقسام', icon: FolderTree, phase: 'P7' },
        ],
      },
      {
        label: 'الإدارة',
        items: [
          { to: paths.adminUsers, label: 'المستخدمون', icon: Users, phase: 'P7' },
          { to: paths.adminOwnerEarnings, label: 'أرباح المالكين', icon: Wallet, phase: 'P7' },
          { to: paths.adminPayments, label: 'سجل الدفعات', icon: Receipt, phase: 'P7' },
          { to: paths.adminSettings, label: 'الإعدادات', icon: Settings, phase: 'P7' },
        ],
      },
    ],
  },
  [ROLES.TECHNICIAN]: {
    title: 'لوحة الفني',
    groups: [
      {
        items: [
          {
            to: paths.technicianRequests,
            label: 'الطلبات المفتوحة',
            icon: ListChecks,
            phase: 'P8',
          },
          { to: paths.technicianVisits, label: 'زياراتي', icon: CalendarCheck, phase: 'P8' },
        ],
      },
    ],
  },
  [ROLES.OWNER]: {
    title: 'صاحب الأداة',
    groups: [
      {
        items: [
          { to: paths.owner, label: 'أدواتي', icon: ClipboardList, end: true, phase: 'P8' },
          { to: paths.ownerEarnings, label: 'أرباحي', icon: Banknote, phase: 'P8' },
        ],
      },
    ],
  },
});

/**
 * A role's menu without the screens of phases not built yet (no links to 404).
 * Items without `phase` are built.
 */
export function visibleNav(config) {
  if (!config) return config;
  return {
    ...config,
    groups: config.groups
      .map((g) => ({ ...g, items: g.items.filter((i) => !i.phase || BUILT_PHASES.has(i.phase)) }))
      .filter((g) => g.items.length),
  };
}
