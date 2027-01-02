import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout.tsx';
import { AlertPage } from './pages/AlertPage.tsx';
import { Caught } from './pages/Caught.tsx';
import { Loading, NoAnswer } from './pages/Loading.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Packages } from './pages/Packages.tsx';
import { Rules } from './pages/Rules.tsx';
import { Sieves } from './pages/Sieves.tsx';
import { loadScanner, scannerReloads } from './siftmere.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    loader: loadScanner,
    shouldRevalidate: scannerReloads,
    HydrateFallback: Loading,
    ErrorBoundary: NoAnswer,
    children: [
      { index: true, Component: Sieves, ...page('The sieves', 'App') },
      { path: 'caught', Component: Caught, ...page('What they caught', 'App') },
      { path: 'alerts/:id', Component: AlertPage, ...page('An alert', 'App') },
      { path: 'packages', Component: Packages, ...page('Packages', 'App') },
      { path: 'rules', Component: Rules, ...page('House rules', 'App') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
