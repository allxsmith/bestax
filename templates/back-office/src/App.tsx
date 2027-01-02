import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Claim } from './pages/Claim';
import { Count } from './pages/Count';
import { Expenses } from './pages/Expenses';
import { Home } from './pages/Home';
import { Invoice } from './pages/Invoice';
import { InvoiceEdit } from './pages/InvoiceEdit';
import { Invoices } from './pages/Invoices';
import { Item } from './pages/Item';
import { NotFound } from './pages/NotFound';
import { Order } from './pages/Order';
import { Stock } from './pages/Stock';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('The line', 'App') },
      { path: 'stock', Component: Stock, ...page('Stock', 'App') },
      { path: 'stock/:id', Component: Item, ...page('One thing', 'App') },
      { path: 'count', Component: Count, ...page('Count', 'App') },
      { path: 'order', Component: Order, ...page('New order', 'App') },
      { path: 'order/:id', Component: Order },
      { path: 'invoices', Component: Invoices, ...page('Invoices', 'App') },
      {
        path: 'invoices/new',
        Component: InvoiceEdit,
        ...page('New invoice', 'App'),
      },
      {
        path: 'invoices/:n',
        Component: Invoice,
        ...page('One invoice', 'App'),
      },
      { path: 'invoices/:n/edit', Component: InvoiceEdit },
      { path: 'expenses', Component: Expenses, ...page('Expenses', 'App') },
      { path: 'claim', Component: Claim, ...page('Claim', 'App') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
