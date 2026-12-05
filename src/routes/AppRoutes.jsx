import { Suspense, lazy } from 'react';
import { loadPackagePage, loadToolPage } from '@/routes/preload';
import {
  Navigate,
  Outlet,
  ScrollRestoration,
  createBrowserRouter,
  useRouteError,
} from 'react-router-dom';
import { MainLayout } from '@/layouts/MainLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { SkeletonList } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionBootstrap } from '@/components/auth/SessionBootstrap';
import { OTP_PURPOSE } from '@/constants/otpPurpose';
import { GuestRoute } from './GuestRoute';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { CUSTOMER_FEATURE_ROLES, ROLES } from '@/constants/roles';
import { paths } from './routePaths';

const HomePage = lazy(() => import('@/pages/public/HomePage'));
const ToolsPage = lazy(() => import('@/pages/public/ToolsPage'));
const ToolPage = lazy(loadToolPage);
const ToolSafetyPage = lazy(() => import('@/pages/public/ToolSafetyPage'));
const PackagesPage = lazy(() => import('@/pages/public/PackagesPage'));
const PackagePage = lazy(loadPackagePage);
const AboutPage = lazy(() => import('@/pages/public/AboutPage'));
const CartPage = lazy(() => import('@/pages/cart/CartPage'));
const CheckoutPage = lazy(() => import('@/pages/checkout/CheckoutPage'));
const BookingConfirmedPage = lazy(() => import('@/pages/checkout/BookingConfirmedPage'));
const NotFoundPage = lazy(() => import('@/pages/errors/NotFoundPage'));
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const AdminBookingsPage = lazy(() => import('@/pages/admin/AdminBookingsPage'));
const AdminBookingPage = lazy(() => import('@/pages/admin/AdminBookingPage'));
const AdminTechRequestsPage = lazy(() => import('@/pages/admin/AdminTechRequestsPage'));
const AdminToolsPage = lazy(() => import('@/pages/admin/AdminToolsPage'));
const AdminToolPage = lazy(() => import('@/pages/admin/AdminToolPage'));
const AdminPackagesPage = lazy(() => import('@/pages/admin/AdminPackagesPage'));
const AdminCategoriesPage = lazy(() => import('@/pages/admin/AdminCategoriesPage'));
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'));
const AdminUserPage = lazy(() => import('@/pages/admin/AdminUserPage'));
const AdminEarningsPage = lazy(() => import('@/pages/admin/AdminEarningsPage'));
const AdminPaymentsPage = lazy(() => import('@/pages/admin/AdminPaymentsPage'));
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'));
const TechnicianRequestsPage = lazy(() => import('@/pages/technician/TechnicianRequestsPage'));
const TechnicianVisitsPage = lazy(() => import('@/pages/technician/TechnicianVisitsPage'));
const TechnicianVisitPage = lazy(() => import('@/pages/technician/TechnicianVisitPage'));
const TechnicianEarningsPage = lazy(() => import('@/pages/technician/TechnicianEarningsPage'));
const OwnerEarningsPage = lazy(() => import('@/pages/owner/OwnerEarningsPage'));
const ForbiddenPage = lazy(() => import('@/pages/errors/ForbiddenPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const OtpPhonePage = lazy(() => import('@/pages/auth/OtpPhonePage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const OtpVerifyPage = lazy(() => import('@/pages/auth/OtpVerifyPage'));
const SetPasswordPage = lazy(() => import('@/pages/auth/SetPasswordPage'));
const ProfilePage = lazy(() => import('@/pages/account/ProfilePage'));
const MyBookingsPage = lazy(() => import('@/pages/account/MyBookingsPage'));
const BookingDetailsPage = lazy(() => import('@/pages/account/BookingDetailsPage'));
// Behind import.meta.env.DEV so production builds drop the chunk entirely (P11.1).
const UiShowcasePage = import.meta.env.DEV
  ? lazy(() => import('@/pages/dev/UiShowcasePage'))
  : null;

const FULL_BLEED = Object.freeze({ fullBleed: true });

function PageFallback() {
  return (
    <div className="mx-auto max-w-4xl p-4">
      <SkeletonList rows={3} />
    </div>
  );
}

/** Wraps a lazy page in Suspense (dashboard bundles are split per role, P9.3). */
export function page(Component, props) {
  return (
    <Suspense fallback={<PageFallback />}>
      <Component {...props} />
    </Suspense>
  );
}

function RouteError() {
  const error = useRouteError();
  return (
    <div className="mx-auto max-w-lg p-6">
      <ErrorState
        title="تعذّر عرض هذه الصفحة"
        message={error?.message && /[؀-ۿ]/.test(error.message) ? error.message : undefined}
        onRetry={() => window.location.reload()}
      />
    </div>
  );
}

/**
 * Root element: validates the stored session once per load (P2.8), then renders the page.
 * A new page opens at the top, and «back» returns to where the reader was. The key is the
 * path, so changing the catalog's filters or page (the query string) keeps the position.
 */
function Root() {
  return (
    <>
      <SessionBootstrap />
      <ScrollRestoration getKey={(location) => location.pathname} />
      <Outlet />
    </>
  );
}

/**
 * Auth flows in the backend's order (OQ-38):
 * registration = details → code; recovery = phone → code → new password.
 */
const authFlowRoutes = [
  { path: paths.register, element: page(RegisterPage) },
  { path: paths.registerVerify, element: page(OtpVerifyPage, { purpose: OTP_PURPOSE.REGISTER }) },
  { path: paths.forgotPassword, element: page(OtpPhonePage, { purpose: OTP_PURPOSE.RESET }) },
  {
    path: paths.forgotPasswordVerify,
    element: page(OtpVerifyPage, { purpose: OTP_PURPOSE.RESET }),
  },
  { path: paths.forgotPasswordReset, element: page(SetPasswordPage) },
];

/**
 * Route tree (§7.13). Pages of later phases are added in their phase.
 * Customer routes use <RoleRoute roles={CUSTOMER_FEATURE_ROLES}> (C68); dashboards use
 * <RoleRoute roles={[ROLES.ADMIN]}> etc. inside DashboardLayout.
 */
export function buildRoutes() {
  const isDev = import.meta.env.DEV;
  return [
    {
      element: <Root />,
      errorElement: <RouteError />,
      children: [
        {
          element: (
            <GuestRoute>
              <AuthLayout />
            </GuestRoute>
          ),
          children: [{ path: paths.login, element: page(LoginPage) }, ...authFlowRoutes],
        },
        {
          path: paths.home,
          element: <MainLayout />,
          children: [
            // Discovery (P3): open to everyone, full-width bands.
            { index: true, element: page(HomePage), handle: FULL_BLEED },
            { path: paths.tools, element: page(ToolsPage), handle: FULL_BLEED },
            { path: paths.tool(), element: page(ToolPage), handle: FULL_BLEED },
            { path: paths.toolSafety(), element: page(ToolSafetyPage), handle: FULL_BLEED },
            { path: paths.packages, element: page(PackagesPage), handle: FULL_BLEED },
            { path: paths.package(), element: page(PackagePage), handle: FULL_BLEED },
            { path: paths.about, element: page(AboutPage), handle: FULL_BLEED },
            // Cart is open to visitors (P3.8); checkout needs a customer-feature role (C68).
            { path: paths.cart, element: page(CartPage), handle: FULL_BLEED },
            {
              element: <RoleRoute roles={CUSTOMER_FEATURE_ROLES} />,
              children: [
                { path: paths.checkout, element: page(CheckoutPage), handle: FULL_BLEED },
                {
                  path: paths.bookingConfirmed(),
                  element: page(BookingConfirmedPage),
                  handle: FULL_BLEED,
                },
                // «حجوزاتي» (P5).
                { path: paths.accountBookings, element: page(MyBookingsPage), handle: FULL_BLEED },
                {
                  path: paths.accountBooking(),
                  element: page(BookingDetailsPage),
                  handle: FULL_BLEED,
                },
              ],
            },
            {
              element: <ProtectedRoute />,
              children: [
                { path: paths.accountProfile, element: page(ProfilePage), handle: FULL_BLEED },
              ],
            },
            { path: paths.forbidden, element: page(ForbiddenPage) },
            { path: '*', element: page(NotFoundPage) },
          ],
        },
        {
          // Admin (P6, P7): ≥ 1280 px, one DashboardLayout whose menu comes from the role.
          path: paths.admin,
          element: (
            <RoleRoute roles={[ROLES.ADMIN]}>
              <DashboardLayout />
            </RoleRoute>
          ),
          children: [
            { index: true, element: page(AdminDashboardPage) },
            { path: paths.adminBookings, element: page(AdminBookingsPage) },
            { path: paths.adminBooking(), element: page(AdminBookingPage) },
            { path: paths.adminTechRequests, element: page(AdminTechRequestsPage) },
            // Management (P7).
            { path: paths.adminTools, element: page(AdminToolsPage) },
            { path: paths.adminTool(), element: page(AdminToolPage) },
            { path: paths.adminPackages, element: page(AdminPackagesPage) },
            { path: paths.adminCategories, element: page(AdminCategoriesPage) },
            { path: paths.adminUsers, element: page(AdminUsersPage) },
            { path: paths.adminUser(), element: page(AdminUserPage) },
            { path: paths.adminOwnerEarnings, element: page(AdminEarningsPage) },
            { path: paths.adminPayments, element: page(AdminPaymentsPage) },
            { path: paths.adminSettings, element: page(AdminSettingsPage) },
            { path: '*', element: page(NotFoundPage) },
          ],
        },
        {
          // Technician (P8): from 360 px.
          element: (
            <RoleRoute roles={[ROLES.TECHNICIAN]}>
              <DashboardLayout />
            </RoleRoute>
          ),
          children: [
            { path: paths.technicianRequests, element: page(TechnicianRequestsPage) },
            { path: paths.technicianVisits, element: page(TechnicianVisitsPage) },
            { path: paths.technicianVisit(), element: page(TechnicianVisitPage) },
            { path: paths.technicianEarnings, element: page(TechnicianEarningsPage) },
          ],
        },
        {
          // Owner (P8): from 360 px.
          element: (
            <RoleRoute roles={[ROLES.OWNER]}>
              <DashboardLayout />
            </RoleRoute>
          ),
          children: [
            // No backend endpoint lists the owner's units (OQ-52): /owner opens the earnings.
            { path: paths.owner, element: <Navigate to={paths.ownerEarnings} replace /> },
            { path: paths.ownerEarnings, element: page(OwnerEarningsPage) },
          ],
        },
        ...(isDev ? [{ path: paths.devUi, element: page(UiShowcasePage) }] : []),
      ],
    },
  ];
}

export function createAppRouter() {
  return createBrowserRouter(buildRoutes());
}
