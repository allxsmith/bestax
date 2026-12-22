import { useEffect, useRef } from 'react';
import {
  NavLink,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
  useNavigationType,
  type Location,
} from 'react-router';
import { Button, Icon, Theme } from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { NAV, PRODUCT } from './content';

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
        ? `${title} - ${PRODUCT.title}`
        : `${PRODUCT.title} - ${PRODUCT.tagline}`;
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
 * A link to a section of a page, `/build-log#release-week-8`, scrolls to it. Back and
 * Forward return to where the visitor was, which ScrollRestoration does.
 */
function useScrollToSection() {
  const { hash, key, pathname } = useLocation();
  const type = useNavigationType();
  const lastRef = useRef(pathname);
  useEffect(() => {
    // A plain link to a section, `#join`, is a POP too, on its own page.
    const returning = type === 'POP' && lastRef.current !== pathname;
    lastRef.current = pathname;
    if (!hash || returning) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key, pathname, type]);
}

/**
 * Every page, between the navbar and the footer. The site's primary is
 * Bulma's own link color, taken from its variables, so its buttons and the
 * blocks' tiles and tags are the brand's indigo.
 */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useScrollToSection();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="var(--bulma-link-h)"
      primaryS="var(--bulma-link-s)"
      primaryL="var(--bulma-link-l)"
      // Text in the brand's color sits on its soft shade, in the tags, so in
      // light it's a step stronger than bestax's own.
      bulmaVars={{
        '--bulma-primary-invert-l': 'var(--bulma-link-invert-l)',
        '--bulma-primary-on-scheme-l': {
          light: '53%',
          dark: 'var(--bulma-link-on-scheme-l)',
        },
      }}
    >
      <div className="tape-page">
        <SiteNavbar
          contained
          transparent
          className="tape-nav"
          brand={<Brand />}
          links={NAV}
          touchActions={<SchemeToggle />}
          actions={
            <>
              <SchemeToggle className="tape-touch-hidden" />
              <Button as={NavLink} to="/spot" color="primary" isOutlined>
                <Icon name="ticket" />
                <span>Check your spot</span>
              </Button>
            </>
          }
        />
        <main id="main">
          <Outlet />
        </main>
      </div>
      <SiteFooter
        brand={<Brand />}
        about="Records the requests your service really gets, and replays them against your branch before you merge."
        columns={[
          {
            title: 'Tapewright',
            items: [
              { label: 'Build log', to: '/build-log' },
              { label: 'Why', to: '/why' },
            ],
          },
          {
            title: 'The waitlist',
            items: [
              { label: 'Join the waitlist', to: '/#join' },
              { label: 'Check your spot', to: '/spot' },
              { label: 'Leave the waitlist', to: '/leave' },
            ],
          },
        ]}
        copyright="© 2026 Tapewright, Inc. An invented company, made for a bestax template."
      />
      <ScrollRestoration getKey={placeOf} />
    </Theme>
  );
}
