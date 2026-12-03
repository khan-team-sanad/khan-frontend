import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * P11.1: a build without mocks must not ship the MSW worker. Vite copies public/ as is,
 * so the file is removed from the output after the bundle is written.
 */
function dropMockWorker(useMocks) {
  let outDir;
  return {
    name: 'khan:drop-mock-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      if (!useMocks) rmSync(resolve(outDir, 'mockServiceWorker.js'), { force: true });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // P10: when some domains go to the real backend, /api is proxied to it in development
  // (same-origin, so no CORS setup is needed locally). Unset = no proxy.
  const proxyTarget = env.DEV_PROXY_TARGET;
  // The backend's own path prefix. Unset keeps /api/v1; "/" maps /api/v1/x to /x
  // (the test backend of 2026-12-02 has no prefix).
  const proxyPath = env.DEV_PROXY_PATH;

  return {
    plugins: [react(), dropMockWorker(env.VITE_USE_MOCKS === 'true')],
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
