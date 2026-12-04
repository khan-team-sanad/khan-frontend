import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';
import { server } from './msw-server';
import { db } from '@/mocks/db';
import { devState } from '@/mocks/devState';
import { serverClock } from '@/api/serverClock';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { EMPTY_DRAFT, useCartStore } from '@/store/cartStore';

// findBy*/waitFor default to 1 s. The end-to-end flow tests (mock latency off, but many
// renders) missed that on a loaded machine; 4 s keeps them stable without hiding failures.
configure({ asyncUtilTimeout: 4000 });

// The app is RTL Arabic (§4.2); tests run with the same document direction.
document.documentElement.lang = 'ar';
document.documentElement.dir = 'rtl';

// jsdom has no layout, so it cannot scroll (ScrollRestoration, step changes).
window.scrollTo = () => {};

// jsdom lacks matchMedia (used by useMediaQuery and framer-motion's reduced-motion check).
if (typeof window.matchMedia !== 'function') {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}

// jsdom lacks IntersectionObserver (framer-motion whileInView): report everything visible.
if (typeof window.IntersectionObserver !== 'function') {
  window.IntersectionObserver = class {
    constructor(callback) {
      this.callback = callback;
    }
    observe(target) {
      this.callback([{ isIntersecting: true, target, intersectionRatio: 1 }], this);
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

// Fresh mock data per test, no random latency, real time.
beforeEach(() => {
  devState.set({ latency: false, networkFailure: false, clockOffsetMs: 0 });
  db.reset();
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  serverClock.reset();
  useAuthStore.setState({ token: null, user: null });
  useUiStore.setState({ toasts: [], mobileMenuOpen: false, sidebarOpen: false });
  useCartStore.setState({ items: [], draft: { ...EMPTY_DRAFT } });
  localStorage.clear();
});

afterAll(() => server.close());
