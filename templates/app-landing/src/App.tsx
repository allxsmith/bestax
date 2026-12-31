import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Download } from './pages/Download';
import { Features } from './pages/Features';
import { Help } from './pages/Help';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Pricing } from './pages/Pricing';
import { Privacy } from './pages/Privacy';
import { WhatsNew } from './pages/WhatsNew';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'features', Component: Features, ...page('Features', 'Public') },
      { path: 'pricing', Component: Pricing, ...page('Pricing', 'Public') },
      {
        path: 'whats-new',
        Component: WhatsNew,
        ...page("What's new", 'Public'),
      },
      { path: 'help', Component: Help, ...page('Help', 'Public') },
      { path: 'download', Component: Download, ...page('Download', 'Public') },
      { path: 'privacy', Component: Privacy, ...page('Privacy', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
