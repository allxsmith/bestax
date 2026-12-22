import { useEffect, useRef } from 'react';
import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
  useNavigationType,
  type Location,
} from 'react-router';
import { Button, Icon, Theme, ToastContainer } from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { APP, NAV } from './content';

/** The browser tab takes the deepest page's title. */
function usePageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title =
      title && title !== 'Home'
        ? `${title} - ${APP.name}`
        : `${APP.name} - plant care that knows the weather`;
  }, [title]);
}

/**
 * What a page's scroll place is kept under. The router gives the page a tab
 * opened at, and each one a plain `#main` link reached, the same key, so
 * those go by their address.
 */
function placeOf({ key, pathname, search, hash }: Location) {
  return key === 'default' ? pathname + search + hash : key;
}

/**
 * A link to a section of a page, `/help#contact`, scrolls to it. Back and
 * Forward return to where the visitor was, which ScrollRestoration does.
 */
function useScrollToSection() {
  const { hash, key, pathname } = useLocation();
  const type = useNavigationType();
  const lastRef = useRef(pathname);
  useEffect(() => {
    // A plain link to a section, `#main`, is a POP too, on its own page.
    const returning = type === 'POP' && lastRef.current !== pathname;
    lastRef.current = pathname;
    if (!hash || returning) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key, pathname, type]);
}

/**
 * Every page, between the navbar and the footer. The site's primary is
 * Bulma's own success green, taken from its variables, so its buttons and
 * the blocks' tiles and tags are the app's color, with dark ink on it.
 */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useScrollToSection();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="var(--bulma-success-h)"
      primaryS="var(--bulma-success-s)"
      primaryL="var(--bulma-success-l)"
      bulmaVars={{
        '--bulma-primary-invert-l': 'var(--bulma-success-invert-l)',
        // Bulma works out a text shade at build time for its default primary, so
        // this points it at the success color's stock one.
        '--bulma-primary-on-scheme-l': 'var(--bulma-success-on-scheme-l)',
      }}
    >
      <SiteNavbar
        contained
        className="rain-nav"
        brand={<Brand />}
        links={NAV}
        touchActions={<SchemeToggle />}
        actions={
          <>
            <SchemeToggle className="rain-touch-hidden" />
            <Button as={Link} to="/download" color="primary">
              <Icon name="mobile-screen-button" />
              <span>Get the app</span>
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="A plant-care app that learns each plant, checks the forecast and reminds you on the right day."
        columns={[
          {
            title: 'App',
            items: [
              { label: 'Features', to: '/features' },
              { label: 'Pricing', to: '/pricing' },
              { label: 'What’s new', to: '/whats-new' },
              { label: 'Download', to: '/download' },
            ],
          },
          {
            title: 'Help',
            items: [
              { label: 'Help center', to: '/help' },
              { label: 'Contact us', to: '/help#contact' },
              { label: 'Privacy', to: '/privacy' },
            ],
          },
          {
            title: 'Say hello',
            items: [
              {
                label: APP.hello,
                icon: 'envelope',
                href: `mailto:${APP.hello}`,
              },
              {
                label: APP.press,
                icon: 'newspaper',
                href: `mailto:${APP.press}`,
              },
            ],
          },
        ]}
        copyright="© 2026 Rainpip Co. An invented company, made for a bestax template."
      />
      <ToastContainer />
      <ScrollRestoration getKey={placeOf} />
    </Theme>
  );
}
