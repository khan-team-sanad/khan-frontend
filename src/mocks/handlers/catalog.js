import { http } from 'msw';
import { db } from '../db';
import { matchesQuery, orderedImages } from '../rules/catalog';
import { toolAvailabilityNow } from '../rules/booking';
import { mockClock } from '../devState';
import { API, error, json, withMockBehaviour } from './respond';

/**
 * Public configuration and catalog. The catalog follows the backend's published shape
 * (khan-api, P10; docs/api-contract.md §3.2): `{ success, data }`, `search` and `limit`,
 * `{ items, total, totalPages }` for tools and a plain array for packages. `/config/public`
 * is not on the backend and keeps the proposed shape (C7, G3, G4, OQ-08).
 * Only active tools (isActive = true) are visible (P3 acceptance 2).
 */

const ok = (data) => json({ success: true, data });

function activeTool(id) {
  const tool = db.findById('tools', Number(id));
  return tool && tool.isActive ? tool : null;
}

function imagesOf(toolId) {
  return orderedImages(db.filter('toolImages', (img) => img.toolId === toolId)).map((img) => ({
    id: img.id,
    imageUrl: img.imageUrl,
    isPrimary: img.isPrimary,
  }));
}

function categoryRef(categoryId) {
  const category = db.findById('categories', categoryId);
  return category ? { id: category.id, name: category.name } : null;
}

const LOCKING = new Set(['CONFIRMED', 'ACTIVE']);

/**
 * Like the live server (2026-12-04): copies free right now (not held in a live cart, not
 * locked by a booking) and copies held in carts.
 */
function copyCounts(toolId) {
  const t = mockClock.nowMs();
  const held = new Set(
    db
      .table('carts')
      .filter((cart) => Date.parse(cart.expiresAt) > t)
      .flatMap((cart) => cart.items.map((i) => i.unitId)),
  );
  const booked = new Set(
    db
      .table('bookingItems')
      .filter((bi) => LOCKING.has(db.findById('bookings', bi.bookingId)?.status))
      .map((bi) => bi.toolUnitId),
  );
  const units = db.filter('toolUnits', (u) => u.toolId === toolId && u.status === 'AVAILABLE');
  return {
    availableCount: units.filter((u) => !held.has(u.id) && !booked.has(u.id)).length,
    inCartCount: units.filter((u) => held.has(u.id)).length,
  };
}

function availabilityFields({ status, availableAt }) {
  return availableAt ? { availabilityStatus: status, availableAt } : { availabilityStatus: status };
}

function toolCard(tool) {
  return {
    id: tool.id,
    name: tool.name,
    hourlyPrice: tool.hourlyPrice,
    dailyPrice: tool.dailyPrice,
    depositAmount: tool.depositAmount,
    technicianFee: tool.technicianFee ?? 0,
    category: categoryRef(tool.categoryId),
    images: imagesOf(tool.id),
    // OQ-37: flat, as the backend sends it (availabilityStatus, 2026-12-04).
    ...availabilityFields(toolAvailabilityNow(db, tool.id, mockClock.nowMs())),
    ...copyCounts(tool.id),
  };
}

function toolDetails(tool) {
  return {
    ...toolCard(tool),
    description: tool.description || null,
    safetyVideoUrl: tool.safetyVideoUrl ?? null,
    // OQ-08: a per-tool number is optional (the backend has no general number, OQ-54).
    consultPhone: tool.consultPhone ?? null,
    packageTools: db
      .filter('packageTools', (pt) => pt.toolId === tool.id)
      .map((pt) => ({ pt, pkg: db.findById('packages', pt.packageId) }))
      .filter(({ pkg }) => pkg && pkg.isActive !== false)
      .map(({ pt, pkg }) => ({
        quantity: pt.quantity ?? 1,
        package: { id: pkg.id, name: pkg.name },
      })),
  };
}

function packageView(pkg) {
  const packageTools = db
    .filter('packageTools', (pt) => pt.packageId === pkg.id)
    .map((pt) => ({ pt, tool: db.findById('tools', pt.toolId) }))
    .filter(({ tool }) => tool)
    .map(({ pt, tool }) => ({
      quantity: pt.quantity ?? 1,
      tool: { id: tool.id, name: tool.name, images: imagesOf(tool.id) },
    }));
  return {
    id: pkg.id,
    name: pkg.name,
    description: pkg.description || null,
    imageUrl: pkg.imageUrl ?? null,
    hourlyPrice: pkg.hourlyPrice,
    dailyPrice: pkg.dailyPrice,
    packageTools,
  };
}

const notFound = () => error(404, 'NOT_FOUND', 'لم نجد ما تبحث عنه.');

export const catalogHandlers = [
  http.get(
    `${API}/categories`,
    withMockBehaviour(() =>
      ok(
        db.table('categories').map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description || null,
        })),
      ),
    ),
  ),

  http.get(
    `${API}/tools`,
    withMockBehaviour(({ request }) => {
      const url = new URL(request.url);
      const search = url.searchParams.get('search');
      const categoryId = url.searchParams.get('categoryId');
      const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
      const limit = Math.max(1, Number(url.searchParams.get('limit')) || 10);
      const tools = db
        .filter('tools', (t) => t.isActive)
        .filter((t) => !categoryId || String(t.categoryId) === categoryId)
        .filter((t) => matchesQuery(t, search));
      return ok({
        items: tools.slice((page - 1) * limit, page * limit).map(toolCard),
        total: tools.length,
        totalPages: Math.ceil(tools.length / limit),
      });
    }),
  ),

  http.get(
    `${API}/tools/:id`,
    withMockBehaviour(({ params }) => {
      const tool = activeTool(params.id);
      return tool ? ok(toolDetails(tool)) : notFound();
    }),
  ),

  http.get(
    `${API}/packages`,
    withMockBehaviour(() => ok(db.table('packages').map(packageView))),
  ),

  http.get(
    `${API}/packages/:id`,
    withMockBehaviour(({ params }) => {
      const pkg = db.findById('packages', Number(params.id));
      return pkg ? ok(packageView(pkg)) : notFound();
    }),
  ),
];
