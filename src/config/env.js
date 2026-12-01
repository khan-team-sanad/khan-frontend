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
  VITE_USE_MOCKS: z.enum(['true', 'false']),
  // P10.3: comma-separated domains kept on MSW (e.g. "bookings,admin"); empty = all of them.
  VITE_MOCK_DOMAINS: z
    .string()
    .regex(/^[a-z,\s]*$/, { message: 'must be a comma-separated list of domain names' })
    .optional(),
  VITE_MAP_TILES_URL: z
    .string()
    .min(1)
    .refine((v) => v.includes('{z}') && v.includes('{x}') && v.includes('{y}'), {
      message: 'must be a tile URL template containing {z}, {x} and {y}',
    }),
});

/**
 * @param {Record<string, unknown>} raw
 * @returns {{ apiBaseUrl: string, useMocks: boolean, mockDomains: string[] | null, mapTilesUrl: string, isDev: boolean }}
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
  const mockDomains = (data.VITE_MOCK_DOMAINS ?? '')
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean);
  return {
    apiBaseUrl: data.VITE_API_BASE_URL.replace(/\/+$/, ''),
    useMocks: data.VITE_USE_MOCKS === 'true',
    // null = every domain on MSW. Names are checked against the mock domain list at start-up.
    mockDomains: mockDomains.length ? mockDomains : null,
    mapTilesUrl: data.VITE_MAP_TILES_URL,
    isDev: Boolean(raw.DEV),
  };
}

export const env = parseEnv(import.meta.env);
