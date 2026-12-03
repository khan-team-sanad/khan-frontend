import { http } from 'msw';
import { db } from '../db';
import { MOCK_ENV } from '../mockEnv';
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
    // OQ-37: mock-only until the backend sends the status now.
    availability: toolAvailabilityNow(db, tool.id, mockClock.nowMs()),
  };
}

function toolDetails(tool) {
  return {
    ...toolCard(tool),
    description: tool.description || null,
    safetyVideoUrl: tool.safetyVideoUrl ?? null,
    // OQ-08: a per-tool number is optional; the general number comes from /config/public.
    consultPhone: tool.consultPhone ?? null,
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
    `${API}/config/public`,
    withMockBehaviour(() =>
      json({
        customerCancelWindowMinutes: MOCK_ENV.customerCancelWindowMinutes,
        hq: MOCK_ENV.hq,
        consultPhone: MOCK_ENV.consultPhone,
        maxAdvanceDays: MOCK_ENV.maxAdvanceDays,
        minLeadMinutes: MOCK_ENV.minLeadMinutes,
        maxDuration: MOCK_ENV.maxDuration,
      }),
    ),
  ),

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
