import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { loadScanner, scannerReloads } from './latchround.tsx';
import { Layout } from './Layout.tsx';
import { FindingPage } from './pages/FindingPage.tsx';
import { Findings } from './pages/Findings.tsx';
import { LastNight } from './pages/LastNight.tsx';
import { Loading, NoAnswer } from './pages/Loading.tsx';
import { Missed } from './pages/Missed.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Scans } from './pages/Scans.tsx';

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
      { index: true, Component: LastNight, ...page('Last night', 'App') },
      { path: 'missed', Component: Missed, ...page('Never reached', 'App') },
      { path: 'scans', Component: Scans, ...page('Scans', 'App') },
      { path: 'findings', Component: Findings, ...page('Findings', 'App') },
      {
        path: 'findings/:id',
        Component: FindingPage,
        ...page('A finding', 'App'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
