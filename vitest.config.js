import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.js';

export default mergeConfig(
  viteConfig({ mode: 'test', command: 'serve' }),
  defineConfig({
    test: {
      environment: 'jsdom',
      environmentOptions: {
        jsdom: { url: 'http://localhost:3000/' },
      },
      setupFiles: ['./tests/setup.js'],
      include: ['src/**/*.test.{js,jsx}', 'tests/**/*.test.{js,jsx}'],
      env: {
        VITE_API_BASE_URL: '/api/v1',
        VITE_USE_MOCKS: 'false',
        VITE_MAP_TILES_URL: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      },
      restoreMocks: true,
      coverage: {
        provider: 'v8',
        reporter: ['text-summary', 'text', 'html'],
        include: ['src/**/*.{js,jsx}'],
        exclude: [
          'src/**/*.test.{js,jsx}',
          'src/main.jsx',
          'src/pages/dev/**',
          'src/mocks/dev-panel/**',
        ],
        // P9.4 target: 80% of lines in api/, store/ and hooks/.
        thresholds: {
          'src/api/**': { lines: 80 },
          'src/store/**': { lines: 80 },
          'src/hooks/**': { lines: 80 },
        },
      },
    },
  }),
);
