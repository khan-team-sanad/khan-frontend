import { createElement } from 'react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity, staleTime: 0 },
      mutations: { retry: false },
    },
  });
}

/**
 * Renders `ui` with the app providers.
 *
 * @param {React.ReactElement} ui
 * @param {{
 *   route?: string,
 *   path?: string,
 *   routes?: { path: string, element: React.ReactElement }[],
 *   queryClient?: QueryClient,
 * }} [options]
 *   `path` mounts `ui` at that route pattern (for useParams); `routes` adds sibling routes
 *   (e.g. a /login page to assert redirects).
 */
export function renderWithProviders(
  ui,
  { route = '/', path = '*', routes = [], queryClient } = {},
) {
  const client = queryClient ?? createTestQueryClient();
  const user = userEvent.setup();

  const tree = createElement(
    QueryClientProvider,
    { client },
    createElement(
      LazyMotion,
      { features: domAnimation, strict: true },
      createElement(
        MotionConfig,
        { reducedMotion: 'always' },
        createElement(
          MemoryRouter,
          { initialEntries: [route] },
          createElement(
            Routes,
            null,
            createElement(Route, { path, element: ui }),
            ...routes.map((r) =>
              createElement(Route, { key: r.path, path: r.path, element: r.element }),
            ),
          ),
        ),
      ),
    ),
  );

  return { user, queryClient: client, ...render(tree) };
}
