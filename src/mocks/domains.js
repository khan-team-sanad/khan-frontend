import { API } from './handlers/respond';

/**
 * API domains for the gradual switch to the real backend (P10.3), in the switch order
 * auth → catalog → bookings → admin → technician, owner. Each domain owns path prefixes
 * under /api/v1; a handler belongs to the domain whose prefix its path starts with.
 */
export const MOCK_DOMAINS = Object.freeze({
  auth: ['/auth', '/me'],
  catalog: ['/config', '/categories', '/tools', '/packages'],
  bookings: ['/bookings'],
  admin: ['/admin', '/media'],
  technician: ['/technician'],
  owner: ['/owner'],
});

/** Whole-segment match: "/me" matches "/me" and "/me/x", never "/media". */
const underPrefix = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);

/** @param {string} path a handler path such as "/api/v1/tools/:id" */
export function domainOf(path) {
  const rest = path.startsWith(API) ? path.slice(API.length) : path;
  return (
    Object.keys(MOCK_DOMAINS).find((domain) =>
      MOCK_DOMAINS[domain].some((prefix) => underPrefix(rest, prefix)),
    ) ?? null
  );
}

/**
 * Keeps the handlers of the listed domains. `null` keeps them all (full mock mode).
 * Throws on an unknown domain name so a typo in VITE_MOCK_DOMAINS fails loudly.
 *
 * @template {{ info: { path: string | RegExp } }} H
 * @param {H[]} handlers
 * @param {string[] | null} domains
 * @returns {H[]}
 */
export function selectHandlers(handlers, domains) {
  if (domains === null) return handlers;
  const unknown = domains.filter((d) => !(d in MOCK_DOMAINS));
  if (unknown.length) {
    throw new Error(
      `VITE_MOCK_DOMAINS: unknown domain(s) ${unknown.join(', ')}. ` +
        `Known: ${Object.keys(MOCK_DOMAINS).join(', ')}.`,
    );
  }
  return handlers.filter((h) => domains.includes(domainOf(String(h.info.path))));
}
