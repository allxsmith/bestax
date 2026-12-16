import { createBrowserRouter } from 'react-router';
import { Layout } from './Layout';
import { Features } from './pages/Features';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Pricing } from './pages/Pricing';

// Each page's handle names it for the browser tab and the page viewer.
export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      {
        index: true,
        Component: Home,
        handle: { title: 'Home', group: 'Public' },
      },
      {
        path: 'features',
        Component: Features,
        handle: { title: 'Features', group: 'Public' },
      },
      {
        path: 'pricing',
        Component: Pricing,
        handle: { title: 'Pricing', group: 'Public' },
      },
      {
        path: '*',
        Component: NotFound,
        handle: { title: 'Page not found', group: 'Errors' },
      },
    ],
  },
]);
