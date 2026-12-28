import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { AgentPage } from './pages/Agent';
import { Agents } from './pages/Agents';
import { Home } from './pages/Home';
import { HomePage } from './pages/HomePage';
import { Homes } from './pages/Homes';
import { NotFound } from './pages/NotFound';
import { Saved } from './pages/Saved';
import { Sell } from './pages/Sell';
import { SellSent } from './pages/SellSent';
import { Tour } from './pages/Tour';
import { Toured } from './pages/Toured';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'homes', Component: Homes, ...page('Find homes', 'Public') },
      {
        path: 'homes/:id',
        Component: HomePage,
        ...page('Home details', 'Public'),
      },
      {
        path: 'homes/:id/tour',
        Component: Tour,
        ...page('Book a tour', 'Public'),
      },
      {
        path: 'homes/:id/toured',
        Component: Toured,
        ...page('Tour booked', 'Public'),
      },
      { path: 'agents', Component: Agents, ...page('Our agents', 'Public') },
      {
        path: 'agents/:id',
        Component: AgentPage,
        ...page('Agent', 'Public'),
      },
      { path: 'saved', Component: Saved, ...page('Saved homes', 'Public') },
      { path: 'sell', Component: Sell, ...page('Sell your home', 'Public') },
      {
        path: 'sell/sent',
        Component: SellSent,
        ...page('Valuation asked for', 'Public'),
      },
      {
        path: '*',
        Component: NotFound,
        ...page('Page not found', 'Errors'),
      },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
