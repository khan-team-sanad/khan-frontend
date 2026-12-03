import { env } from '@/config/env';

/**
 * Image and video paths from the backend are relative (e.g. `uploads/tools/images/x.jpg`)
 * and must be prefixed with the API base (khan-api collection). Absolute URLs, data/blob URLs
 * and root paths (the mock server's placeholders) pass through unchanged.
 *
 * @param {string | null | undefined} path
 * @returns {string | null}
 */
export function mediaUrl(path) {
  if (!path) return null;
  if (/^(https?:|data:|blob:|mock:)/i.test(path) || path.startsWith('/')) return path;
  return `${env.apiBaseUrl}/${path.replace(/^\.?\/+/, '')}`;
}
