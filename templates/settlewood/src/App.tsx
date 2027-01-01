import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Cart } from './pages/Cart';
import { Checkout } from './pages/Checkout';
import { Confirmed } from './pages/Confirmed';
import { Delivery } from './pages/Delivery';
import { NotFound } from './pages/NotFound';
import { Product } from './pages/Product';
import { Reviews } from './pages/Reviews';
import { Swatches } from './pages/Swatches';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Product, ...page('The sofa', 'Public') },
      { path: 'reviews', Component: Reviews, ...page('Reviews', 'Public') },
      {
        path: 'swatches',
        Component: Swatches,
        ...page('Free swatches', 'Public'),
      },
      {
        path: 'delivery',
        Component: Delivery,
        ...page('Delivery and returns', 'Public'),
      },
      { path: 'cart', Component: Cart, ...page('Cart', 'Public') },
      { path: 'checkout', Component: Checkout, ...page('Checkout', 'Public') },
      {
        path: 'order/:id',
        Component: Confirmed,
        ...page('Order confirmed', 'Public'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
