import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { inventoryReloads, loadInventory } from './gapmarsh.tsx';
import { Layout } from './Layout.tsx';
import { First } from './pages/First.tsx';
import { Loading, NoAnswer } from './pages/Loading.tsx';
import { MapPage } from './pages/MapPage.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { PlacePage } from './pages/PlacePage.tsx';
import { Ways } from './pages/Ways.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    loader: loadInventory,
    shouldRevalidate: inventoryReloads,
    HydrateFallback: Loading,
    ErrorBoundary: NoAnswer,
    children: [
      { index: true, Component: MapPage, ...page('The map', 'App') },
      {
        path: 'first',
        Component: First,
        ...page('What to close first', 'App'),
      },
      { path: 'ways', Component: Ways, ...page('Every way in', 'App') },
      { path: 'places/:id', Component: PlacePage, ...page('A place', 'App') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
