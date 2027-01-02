import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { keysReload, loadKeys } from './fobwick.tsx';
import { Layout } from './Layout.tsx';
import { AllKeys } from './pages/AllKeys.tsx';
import { Loading, NoAnswer } from './pages/Loading.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { OneKey } from './pages/OneKey.tsx';
import { Replace } from './pages/Replace.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    loader: loadKeys,
    shouldRevalidate: keysReload,
    HydrateFallback: Loading,
    ErrorBoundary: NoAnswer,
    children: [
      { index: true, Component: OneKey, ...page('One key', 'App') },
      { path: 'keys', Component: AllKeys, ...page('All keys', 'App') },
      { path: 'keys/:id', Component: OneKey, ...page('Another key', 'App') },
      { path: 'replace/:id', Component: Replace, ...page('Replace it', 'App') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
