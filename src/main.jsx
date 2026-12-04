import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Identity 1.1: Tajawal for Arabic. Only the Arabic subset is loaded, so Latin letters and
// digits fall through to Segoe UI (the identity's Latin face). 600 has no file: the browser uses 700.
import '@fontsource/tajawal/arabic-300.css';
import '@fontsource/tajawal/arabic-400.css';
import '@fontsource/tajawal/arabic-500.css';
import '@fontsource/tajawal/arabic-700.css';
import '@fontsource/tajawal/arabic-800.css';
import './styles/index.css';
import App from './App';

/**
 * Entry point. The app talks to the backend only: the mock server (src/mocks) serves the
 * automated tests and is never bundled (PM decision, 2026-12-03).
 */
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
