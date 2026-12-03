import { authHandlers } from './auth';
import { catalogHandlers } from './catalog';
import { bookingHandlers } from './bookings';
import { cartHandlers } from './cart';
import { adminOpsHandlers } from './adminOps';
import { adminCatalogHandlers } from './adminCatalog';
import { roleHandlers } from './roles';

/**
 * All MSW handlers, grouped by domain. Each domain is added in the phase that builds its
 * screens, always before the screen (R7):
 *   auth + me (P2) · catalog + config (P3) · bookings (P4, P5) · admin (P6, P7)
 *   technician + owner (P8)
 */
export const handlers = [
  ...authHandlers,
  ...catalogHandlers,
  ...cartHandlers,
  ...bookingHandlers,
  // Before the catalog routes: /admin/tool-units/:id/status and the QR are more specific.
  ...adminOpsHandlers,
  ...adminCatalogHandlers,
  ...roleHandlers,
];
