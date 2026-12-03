import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Development: /api/v1 is proxied to the backend
  // (same-origin, so no CORS setup is needed locally). Unset = no proxy.
  const proxyTarget = env.DEV_PROXY_TARGET;
  // The backend's own path prefix. Unset keeps /api/v1; "/" maps /api/v1/x to /x
  // (the test backend of 2026-12-02 has no prefix).
  const proxyPath = env.DEV_PROXY_PATH;

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      proxy: proxyTarget
        ? {
            '/api/v1': {
              target: proxyTarget,
              changeOrigin: true,
              secure: true,
              rewrite:
                proxyPath === undefined
                  ? undefined
                  : (path) => path.replace(/^\/api\/v1/, proxyPath.replace(/\/+$/, '')),
            },
          }
        : undefined,
    },
    build: {
      sourcemap: false,
      chunkSizeWarningLimit: 600,
    },
  };
});
