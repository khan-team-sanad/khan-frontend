import { lazy } from 'react';

/** Route objects contributed by the mock server; injected into the router by main.jsx. */
export const mockDevRoutes = [
  {
    path: '/dev/mock',
    Component: lazy(() => import('./MockPanelPage')),
  },
];
