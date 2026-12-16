import { createBrowserRouter } from 'react-router';
import { Layout } from './Layout';
import { Home } from './pages/Home';
import { Menu } from './pages/Menu';
import { NotFound } from './pages/NotFound';
import { PrivateDining } from './pages/PrivateDining';
import { Reserve } from './pages/Reserve';
import { Reserved } from './pages/Reserved';
import { Visit } from './pages/Visit';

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
        path: 'menu',
        Component: Menu,
        handle: { title: 'Menu', group: 'Public' },
      },
      {
        path: 'reserve',
        Component: Reserve,
        handle: { title: 'Book a table', group: 'Public' },
      },
      {
        path: 'reserve/confirmed',
        Component: Reserved,
        handle: { title: 'Booked', group: 'Public' },
      },
      {
        path: 'visit',
        Component: Visit,
        handle: { title: 'Visit us', group: 'Public' },
      },
      {
        path: 'private-dining',
        Component: PrivateDining,
        handle: { title: 'Private dining', group: 'Public' },
      },
      {
        path: '*',
        Component: NotFound,
        handle: { title: 'Page not found', group: 'Errors' },
      },
    ],
  },
]);
