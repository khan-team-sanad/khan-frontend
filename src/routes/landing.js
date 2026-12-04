import { paths } from './routePaths';
import { ROLES } from '@/constants/roles';
import { safeRedirect } from '@/utils/safeRedirect';

/**
 * Where a user lands after signing in when there is no ?next=.
 * The admin lands on today's board (P6), the technician on open requests and the owner on
 * their units (P8). Customers land on the home page.
 *
 * @param {string | undefined} _role
 */
export function landingPathFor(role) {
  if (role === ROLES.ADMIN) return paths.admin;
  if (role === ROLES.TECHNICIAN) return paths.technicianRequests;
  if (role === ROLES.OWNER) return paths.ownerEarnings;
  return paths.home;
}

/** Destination after sign-in: a safe ?next= (P2.5), else the role landing page. */
export function postLoginPath(next, role) {
  const fallback = landingPathFor(role);
  const target = safeRedirect(next, fallback);
  // Never bounce back into the auth screens.
  return [paths.login, paths.register, paths.forgotPassword].some((p) => target.startsWith(p))
    ? fallback
    : target;
}
