import { createElement } from 'react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import { buildRoutes } from '@/routes/AppRoutes';
import { installSessionHandlers } from '@/routes/sessionHandlers';
import { Toaster } from '@/components/ui/Toast';
import { useAuthStore } from '@/store/authStore';
import { db } from '@/mocks/db';
import { mockClock } from '@/mocks/devState';
import { createTestQueryClient } from './renderWithProviders';

/**
 * Renders the real route tree in a memory router, wired like App.jsx (session handlers, toasts),
 * against the MSW handlers. Use for end-to-end flows across pages.
 *
 * @param {string} path initial URL
 * @param {{ state?: unknown }} [options] router state for the initial entry
 */
export function renderApp(path = '/', { state } = {}) {
  const queryClient = createTestQueryClient();
  const router = createMemoryRouter(buildRoutes(), {
    initialEntries: [
      state
        ? {
            pathname: path.split('?')[0],
            search: path.includes('?') ? `?${path.split('?')[1]}` : '',
            state,
          }
        : path,
    ],
  });
  installSessionHandlers(router, queryClient);
  const user = userEvent.setup();
  const utils = render(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(
        LazyMotion,
        { features: domAnimation, strict: true },
        createElement(
          MotionConfig,
          { reducedMotion: 'always' },
          createElement(RouterProvider, { router }),
          createElement(Toaster),
        ),
      ),
    ),
  );
  return { router, user, queryClient, ...utils };
}

/** Current location of a memory router as "path?search". */
export function currentPath(router) {
  const { pathname, search } = router.state.location;
  return `${pathname}${search}`;
}

/**
 * Signs a seeded user in without the UI: creates a mock session and stores it in authStore.
 * @param {string} phone e.g. '0911111111' (سامر)
 */
export function signInAs(phone) {
  const user = db.find('users', (u) => u.phone === phone);
  if (!user) throw new Error(`No seeded user with phone ${phone}`);
  const token = `test_${user.id}_${db.table('sessions').length + 1}`;
  db.insert('sessions', { token, userId: user.id, createdAt: mockClock.iso() });
  useAuthStore.getState().setSession({
    token,
    user: { id: user.id, phone: user.phone, fullName: user.fullName, role: user.role },
  });
  return user;
}
