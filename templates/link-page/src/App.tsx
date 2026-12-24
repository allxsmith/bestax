import { createBrowserRouter } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Album } from './pages/Album';
import { Booking } from './pages/Booking';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Tour } from './pages/Tour';

// Each page's handle, from page(), names it for the page viewer.
export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('The links', 'Public') },
      { path: 'paper-moons', Component: Album, ...page('Album', 'Public') },
      { path: 'tour', Component: Tour, ...page('Tour', 'Public') },
      { path: 'booking', Component: Booking, ...page('Booking', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
]);
