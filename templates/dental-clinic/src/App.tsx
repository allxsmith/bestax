import { createBrowserRouter } from 'react-router';
import { Layout } from './Layout';
import { Book } from './pages/Book';
import { Booked } from './pages/Booked';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Services } from './pages/Services';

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
        path: 'services',
        Component: Services,
        handle: { title: 'Services', group: 'Public' },
      },
      {
        path: 'book',
        Component: Book,
        handle: { title: 'Book a visit', group: 'Public' },
      },
      {
        path: 'book/confirmed',
        Component: Booked,
        handle: { title: 'Booked', group: 'Public' },
      },
      {
        path: '*',
        Component: NotFound,
        handle: { title: 'Page not found', group: 'Errors' },
      },
    ],
  },
]);
