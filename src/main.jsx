import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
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
