import { z } from 'zod';

/**
 * Validated build-time environment (P1.5). Fails fast with a readable message
 * when a variable is missing or malformed.
 */
const envSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .min(1)
    .refine((v) => v.startsWith('/') || /^https?:\/\//.test(v), {
      message: 'must be an absolute http(s) URL or a same-origin path starting with "/"',
    }),
  VITE_MAP_TILES_URL: z
    .string()
    .min(1)
    .refine((v) => v.includes('{z}') && v.includes('{x}') && v.includes('{y}'), {
      message: 'must be a tile URL template containing {z}, {x} and {y}',
    }),
});

/**
 * @param {Record<string, unknown>} raw
 * @returns {{ apiBaseUrl: string, mapTilesUrl: string, isDev: boolean }}
 */
export function parseEnv(raw) {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  const data = result.data;
  return {
    apiBaseUrl: data.VITE_API_BASE_URL.replace(/\/+$/, ''),
    mapTilesUrl: data.VITE_MAP_TILES_URL,
    isDev: Boolean(raw.DEV),
  };
}

export const env = parseEnv(import.meta.env);
