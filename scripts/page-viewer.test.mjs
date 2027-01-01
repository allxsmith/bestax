/**
 * The page viewer's list of pages, from a router's routes
 * (templates/_blocks/page-viewer/src/pages.ts): a route whose path takes a
 * parameter, listed at each of the template's pages that fits it (#2770),
 * the page open now, and the warning about a route the viewer can't list,
 * which fails the gallery's captures of the template
 * (consoleProblem in lib/template-shots.mjs); and which hosts show "Built
 * with bestax" on the page (src/credit.ts). The viewer is TypeScript, which
 * Vitest strips as it loads it; skill-examples-typecheck.test.mjs checks its
 * types in every project that holds it.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import {
  CREDIT,
  onLiveDemo,
  REPOSITORY,
} from '../templates/_blocks/page-viewer/src/credit.ts';
import { page } from '../templates/_blocks/page-viewer/src/handle.ts';
import {
  currentRouterPage,
  pagesFromRoutes,
  UNLISTED_WARNING,
  unlistedRoutes,
  unlistedWarning,
} from '../templates/_blocks/page-viewer/src/pages.ts';
import { hostedDemoUrl } from './lib/demo-host.mjs';
import { demoUrl, emptyDemoIndex } from './lib/template-demos.mjs';
import { PAGE_VIEWER_UNLISTED, consoleProblem } from './lib/template-shots.mjs';

const Customer = () => null;

/** An admin's routes, the shape the admin dashboard template has. */
const ROUTES = [
  {
    id: 'root',
    path: '/',
    children: [
      { id: 'sign-in', path: 'sign-in', ...page('Sign in', 'Account') },
      {
        id: 'app',
        path: 'app',
        handle: { access: 'signed-in' },
        children: [
          { id: 'dashboard', index: true, ...page('Dashboard', 'App') },
          { id: 'customers', path: 'customers', ...page('Customers', 'App') },
          {
            id: 'customer',
            path: 'customers/:id',
            Component: Customer,
            ...page('Customer', 'App'),
          },
          { id: 'settings', path: 'settings', ...page('Settings', 'App') },
        ],
      },
      { id: 'missing', path: '*', ...page('Not found', 'Errors') },
    ],
  },
];

/** Its manifest's pages, with one customer as the example. */
const PAGES = [
  { path: '/', title: 'Sign in' },
  { path: '/app', title: 'Dashboard' },
  { path: '/app/customers', title: 'Customers' },
  { path: '/app/customers/cedar-analytics', title: 'A customer' },
];

const listed = (routes, examples) =>
  pagesFromRoutes(routes, examples).map(({ title, path }) => [title, path]);

/**
 * A router whose matched routes are `ids`, the last of them at `pathname`,
 * under `basename`, as React Router gives each match the address it matched.
 */
const routerAt = (pathname, ids, basename = '') => ({
  routes: ROUTES,
  state: {
    location: { pathname: `${basename}${pathname}`, search: '', hash: '' },
    matches: ids.map((id, i) => ({
      route: { id },
      ...(i === ids.length - 1 ? { pathname } : {}),
    })),
  },
  navigate() {},
  revalidate() {},
  subscribe: () => () => {},
});

describe('a route whose path takes a parameter', () => {
  it("is listed at each of the template's pages that fits it, in its place", () => {
    assert.deepEqual(listed(ROUTES, PAGES), [
      ['Sign in', '/sign-in'],
      ['Dashboard', '/app'],
      ['Customers', '/app/customers'],
      ['Customer', '/app/customers/cedar-analytics'],
      ['Settings', '/app/settings'],
      ['Not found', '/no-such-page'],
    ]);
  });

  it("keeps the route's title, group, access and component, and its pattern", () => {
    const customer = pagesFromRoutes(ROUTES, PAGES).find(
      entry => entry.routeId === 'customer'
    );
    assert.deepEqual(customer, {
      title: 'Customer',
      path: '/app/customers/cedar-analytics',
      pattern: '/app/customers/:id',
      group: 'App',
      access: 'signed-in',
      routeId: 'customer',
      component: Customer,
    });
  });

  it('is listed once for each page that fits, and fits one segment a parameter', () => {
    const pages = [
      ...PAGES,
      { path: '/app/customers/birch-and-co', title: 'Another customer' },
      { path: '/app/customers/cedar-analytics/notes', title: 'Too deep' },
      { path: '/app/clients/cedar-analytics', title: 'Another route' },
    ];
    assert.deepEqual(
      listed(ROUTES, pages).filter(([title]) => title === 'Customer'),
      [
        ['Customer', '/app/customers/cedar-analytics'],
        ['Customer', '/app/customers/birch-and-co'],
      ]
    );
  });

  it('fits a page by its path alone, leaving the query and hash to open with', () => {
    const pages = [{ path: '/app/customers/cedar-analytics?tab=notes#latest' }];
    assert.deepEqual(
      listed(ROUTES, pages).filter(([title]) => title === 'Customer'),
      [['Customer', '/app/customers/cedar-analytics?tab=notes#latest']]
    );
  });

  it('gives way to a fixed route at the same address, titled or not', () => {
    const at = path => [
      {
        id: 'contacts',
        path: 'contacts',
        children: [
          { id: 'contact', path: ':id', ...page('Contact', 'App') },
          path === 'titled'
            ? { id: 'new', path: 'new', ...page('New contact', 'App') }
            : { id: 'new', path: 'new' },
        ],
      },
    ];
    const pages = [{ path: '/contacts/new' }, { path: '/contacts/ines' }];
    assert.deepEqual(listed(at('titled'), pages), [
      ['Contact', '/contacts/ines'],
      ['New contact', '/contacts/new'],
    ]);
    assert.deepEqual(listed(at('untitled'), pages), [
      ['Contact', '/contacts/ines'],
    ]);
  });

  it('gives way to a route with fewer parameters, as the router ranks them', () => {
    const routes = [
      { id: 'any', path: ':section/:id', ...page('Any record', 'App') },
      { id: 'order', path: 'orders/:id', ...page('Order', 'App') },
    ];
    assert.deepEqual(
      listed(routes, [{ path: '/orders/1042' }, { path: '/invoices/7' }]),
      [
        ['Any record', '/invoices/7'],
        ['Order', '/orders/1042'],
      ]
    );
  });

  it('is left out when no page fits it, as are optional segments and splats', () => {
    const routes = [
      ...ROUTES,
      { id: 'lang', path: ':lang?/about', ...page('About', 'Public') },
      { id: 'files', path: 'files/*', ...page('Files', 'App') },
    ];
    const titles = listed(routes, [PAGES[0]]).map(([title]) => title);
    for (const title of ['Customer', 'About', 'Files']) {
      assert.ok(!titles.includes(title), `${title} is listed`);
    }
  });

  it('gives way to an index under it at the same address', () => {
    const routes = [
      {
        id: 'customer',
        path: 'customers/:id',
        ...page('Customer layout', 'App'),
        children: [{ id: 'overview', index: true, ...page('Customer', 'App') }],
      },
    ];
    const pages = [{ path: '/customers/cedar-analytics' }];
    assert.deepEqual(listed(routes, pages), [
      ['Customer', '/customers/cedar-analytics'],
    ]);
    assert.deepEqual(unlistedRoutes(routes, pages), []);
  });
});

describe('the page open now', () => {
  const pages = pagesFromRoutes(ROUTES, PAGES);
  const byId = id => pages.find(entry => entry.routeId === id);

  it('is the deepest route matched that is listed', () => {
    assert.equal(
      currentRouterPage(routerAt('/app', ['root', 'app', 'dashboard']), pages),
      byId('dashboard')
    );
  });

  it("is the example listed at the open address, for a parameter's route", () => {
    const two = pagesFromRoutes(ROUTES, [
      ...PAGES,
      { path: '/app/customers/birch-and-co' },
    ]);
    const router = routerAt('/app/customers/birch-and-co/', [
      'root',
      'app',
      'customer',
    ]);
    assert.equal(
      currentRouterPage(router, two),
      two.find(entry => entry.path === '/app/customers/birch-and-co')
    );
  });

  it("is the route's page at the open address, for one no example names", () => {
    const router = routerAt('/app/customers/birch-and-co', [
      'root',
      'app',
      'customer',
    ]);
    const here = currentRouterPage(router, pages);
    assert.deepEqual(here, {
      ...byId('customer'),
      path: '/app/customers/birch-and-co',
    });
    assert.ok(!pages.includes(here), 'the list holds no page for it');
  });

  it('keeps the page it made for an address while the address stays', () => {
    const at = () =>
      currentRouterPage(
        routerAt('/app/customers/birch-and-co', ['root', 'app', 'customer']),
        pages
      );
    assert.equal(at(), at());
  });

  it('reads the address the router matched, under its basename', () => {
    const ids = ['root', 'app', 'customer'];
    assert.equal(
      currentRouterPage(
        routerAt('/app/customers/cedar-analytics', ids, '/demo'),
        pages
      ),
      byId('customer')
    );
    assert.equal(
      currentRouterPage(
        routerAt('/app/customers/birch-and-co', ids, '/demo'),
        pages
      ).path,
      '/app/customers/birch-and-co'
    );
  });

  it('is none where no matched route is listed', () => {
    assert.equal(
      currentRouterPage(routerAt('/app/x', ['root', 'app']), pages),
      undefined
    );
  });
});

describe('a route the viewer cannot list', () => {
  // What the gallery's capture of a template makes of the warnings its
  // viewer gives: the problems it fails with.
  const captured = examples =>
    unlistedRoutes(ROUTES, examples)
      .map(route => consoleProblem('warning', unlistedWarning(route)))
      .filter(Boolean);

  it('fails no capture of a template with a page that fits it', () => {
    assert.deepEqual(unlistedRoutes(ROUTES, PAGES), []);
    assert.deepEqual(captured(PAGES), []);
  });

  it('fails each capture of one without, naming the route and the fix', () => {
    const pages = PAGES.filter(({ title }) => title !== 'A customer');
    assert.deepEqual(unlistedRoutes(ROUTES, pages), [
      { title: 'Customer', pattern: '/app/customers/:id' },
    ]);
    const [problem, ...rest] = captured(pages);
    assert.deepEqual(rest, []);
    assert.match(problem, /^the page viewer warned: /);
    assert.match(problem, /the route \/app\/customers\/:id \("Customer"\)/);
    assert.match(
      problem,
      /Add a page whose path fits it, such as \/app\/customers\/<id>, to the template's pages: `pages` in template\.json/
    );
  });

  it("starts as the captures look for, which mirror the viewer's", () => {
    assert.equal(UNLISTED_WARNING, PAGE_VIEWER_UNLISTED);
  });
});

describe('"Built with bestax" on the page', () => {
  it('shows on a live demo, wherever the gallery links to one', () => {
    const index = { ...emptyDemoIndex(), templates: { one: {} } };
    assert.ok(onLiveDemo(new URL(hostedDemoUrl(index, 'one')).hostname));
    // The one address they share, each in a folder of it (#3178).
    assert.ok(onLiveDemo('templates.bestax.io'));
    // The two they had before, a subdomain each, which links shared then
    // still open.
    assert.ok(onLiveDemo(new URL(demoUrl(index, 'one')).hostname));
    assert.ok(onLiveDemo('one.templates.bestax.io'));
    assert.ok(onLiveDemo('one.bestax-demos.pages.dev'));
  });

  it("stays off a copy of the project, on its owner's machine or site", () => {
    for (const host of [
      'localhost',
      'example.com',
      'bestax.io',
      'one.pages.dev',
      'my-bestax-demos.pages.dev',
      'templates.bestax.io.example.com',
      'one--5173--abc.local-credentialless.webcontainer.io',
    ]) {
      assert.equal(onLiveDemo(host), false, host);
    }
  });

  it('names bestax and its repository', () => {
    assert.equal(CREDIT, 'Built with bestax');
    assert.equal(REPOSITORY, 'https://github.com/allxsmith/bestax');
  });
});
