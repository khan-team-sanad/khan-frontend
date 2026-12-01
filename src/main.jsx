import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import './styles/index.css';
import App from './App';
import { env } from './config/env';

/**
 * Entry point: the only file in src/ allowed to import src/mocks/ (R4).
 *
 * VITE_USE_MOCKS is compared literally so Vite replaces it at build time: with "false"
 * the mock server and dev panel are dropped from the bundle. No other file changes
 * when switching between mock and real backend (P1 acceptance).
 */
async function bootstrap() {
  let devRoutes = [];
  if (import.meta.env.VITE_USE_MOCKS === 'true') {
    const { startMockServer } = await import('./mocks/browser');
    await startMockServer({ domains: env.mockDomains });
    if (import.meta.env.DEV) {
      ({ mockDevRoutes: devRoutes } = await import('./mocks/dev-panel'));
    }
  }

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App devRoutes={devRoutes} />
    </StrictMode>,
  );
}

bootstrap();
