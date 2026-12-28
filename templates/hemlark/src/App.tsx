import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
} from './blocks/auth-kit';
import { useColorMode } from './blocks/color-scheme';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { AccountFrame, CheckoutLayout, Layout } from './Layout.tsx';
import { About } from './pages/About.tsx';
import { Addresses } from './pages/Addresses.tsx';
import { Bag } from './pages/Bag.tsx';
import { CheckoutPage } from './pages/Checkout.tsx';
import { GiftCards } from './pages/GiftCards.tsx';
import { Help } from './pages/Help.tsx';
import { Home } from './pages/Home.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { OrderPage } from './pages/Order.tsx';
import { Orders } from './pages/Orders.tsx';
import { ProductPage } from './pages/Product.tsx';
import { RepairBooking } from './pages/RepairBooking.tsx';
import { RepairStatus } from './pages/RepairStatus.tsx';
import { Repairs } from './pages/Repairs.tsx';
import { ReturnPage } from './pages/Return.tsx';
import { Saved } from './pages/Saved.tsx';
import { Shop } from './pages/Shop.tsx';
import { Track } from './pages/Track.tsx';

// Every page sits in the color mode the footer's switch sets, held by the
// color-scheme block.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <PageTitle />
      <Outlet />
      <ScrollMemory />
    </Theme>
  );
}

// The store is its routes: the shop, open to anyone, a checkout in a frame of
// its own, the account behind a sign-in, and the auth kit's pages. main.tsx
// hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        {
          Component: Layout,
          children: [
            { index: true, Component: Home, ...page('Home', 'Public') },
            {
              path: 'shop',
              Component: Shop,
              ...page('All clothing', 'Public'),
            },
            {
              path: 'shop/:section',
              Component: Shop,
              ...page('Shop a section', 'Public'),
            },
            {
              path: 'products/:id',
              Component: ProductPage,
              ...page('Product', 'Public'),
            },
            { path: 'bag', Component: Bag, ...page('Your bag', 'Public') },
            {
              path: 'order/:id',
              Component: OrderPage,
              ...page('Order', 'Public'),
            },
            {
              path: 'order/:id/return',
              Component: ReturnPage,
              ...page('Return or exchange', 'Public'),
            },
            {
              path: 'repairs',
              Component: Repairs,
              ...page('Repairs', 'Public'),
            },
            {
              path: 'repairs/book',
              Component: RepairBooking,
              ...page('Book a repair', 'Public'),
            },
            {
              path: 'repairs/:id',
              Component: RepairStatus,
              ...page('Repair', 'Public'),
            },
            { path: 'saved', Component: Saved, ...page('Saved', 'Public') },
            {
              path: 'gift-cards',
              Component: GiftCards,
              ...page('Gift cards', 'Public'),
            },
            {
              path: 'track',
              Component: Track,
              ...page('Track an order', 'Public'),
            },
            { path: 'help', Component: Help, ...page('Help', 'Public') },
            { path: 'about', Component: About, ...page('About', 'Public') },
            {
              middleware: [requireSignedIn],
              // Who may open the pages under it, for the page viewer's locks.
              handle: { access: 'signed-in' },
              children: [
                {
                  path: 'account/orders',
                  Component: Orders,
                  ...page('Orders', 'App'),
                },
                {
                  path: 'account/addresses',
                  Component: Addresses,
                  ...page('Addresses', 'App'),
                },
                { Component: AccountFrame, children: accountRoutes },
              ],
            },
            {
              path: '*',
              Component: NotFound,
              ...page('Page not found', 'Errors'),
            },
          ],
        },
        {
          Component: CheckoutLayout,
          children: [
            {
              path: 'checkout',
              Component: CheckoutPage,
              ...page('Checkout', 'Public'),
            },
          ],
        },
        ...authRoutes,
        // The shop has a page of its own for an address that goes nowhere.
        ...errorRoutes.filter(route => route.path !== '*'),
      ],
      { Component: Root }
    ),
  ];
  return createBrowserRouter(routes, {
    basename: import.meta.env.BASE_URL,
  });
}
