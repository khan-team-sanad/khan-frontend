import { http } from 'msw';
import { db } from '../db';
import { MOCK_ENV } from '../mockEnv';
import { matchesQuery, orderedImages } from '../rules/catalog';
import { toolAvailabilityNow } from '../rules/booking';
import { mockClock } from '../devState';
import { API, error, json, paged, withMockBehaviour } from './respond';

/**
 * Public configuration and catalog (docs/api-contract.md §3.2; C7, G3, G4, OQ-08).
 * Only active tools (isActive = true) are visible (P3 acceptance 2).
 */

function activeTool(id) {
  const tool = db.findById('tools', Number(id));
  return tool && tool.isActive ? tool : null;
}

function imagesOf(toolId) {
  return orderedImages(db.filter('toolImages', (img) => img.toolId === toolId));
}

function toolCard(tool) {
  const primary = imagesOf(tool.id)[0];
  return {
    id: tool.id,
    name: tool.name,
    categoryId: tool.categoryId,
    primaryImageUrl: primary?.imageUrl ?? null,
    hourlyPrice: tool.hourlyPrice,
    dailyPrice: tool.dailyPrice,
    availability: toolAvailabilityNow(db, tool.id, mockClock.nowMs()), // OQ-37
  };
}

function toolDetails(tool) {
  return {
    ...toolCard(tool),
    description: tool.description || null,
    images: imagesOf(tool.id).map((img) => ({
      id: img.id,
      url: img.imageUrl,
      isPrimary: img.isPrimary,
    })),
    depositAmount: tool.depositAmount,
    protectionFee: tool.protectionFee,
    safetyVideoUrl: tool.safetyVideoUrl ?? null,
    // OQ-08: a per-tool number is optional; the general number comes from /config/public.
    consultPhone: tool.consultPhone ?? null,
  };
}

function packageView(pkg) {
  const tools = db
    .filter('packageTools', (pt) => pt.packageId === pkg.id)
    .map((pt) => db.findById('tools', pt.toolId))
    .filter(Boolean)
    .map((t) => ({ id: t.id, name: t.name, imageUrl: imagesOf(t.id)[0]?.imageUrl ?? null }));
  return {
    id: pkg.id,
    name: pkg.name,
    description: pkg.description || null,
    imageUrl: pkg.imageUrl ?? null,
    hourlyPrice: pkg.hourlyPrice,
    dailyPrice: pkg.dailyPrice,
    tools,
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
      json(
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
      const q = url.searchParams.get('q');
      const categoryId = url.searchParams.get('categoryId');
      const tools = db
        .filter('tools', (t) => t.isActive)
        .filter((t) => !categoryId || String(t.categoryId) === categoryId)
        .filter((t) => matchesQuery(t, q))
        .map(toolCard);
      return json(
        paged(tools, {
          page: url.searchParams.get('page'),
          pageSize: url.searchParams.get('pageSize'),
        }),
      );
    }),
  ),

  http.get(
    `${API}/tools/:id`,
    withMockBehaviour(({ params }) => {
      const tool = activeTool(params.id);
      return tool ? json(toolDetails(tool)) : notFound();
    }),
  ),

  http.get(
    `${API}/packages`,
    withMockBehaviour(({ request }) => {
      const url = new URL(request.url);
      return json(
        paged(db.table('packages').map(packageView), {
          page: url.searchParams.get('page'),
          pageSize: url.searchParams.get('pageSize'),
        }),
      );
    }),
  ),

  http.get(
    `${API}/packages/:id`,
    withMockBehaviour(({ params }) => {
      const pkg = db.findById('packages', Number(params.id));
      return pkg ? json(packageView(pkg)) : notFound();
    }),
  ),
];
