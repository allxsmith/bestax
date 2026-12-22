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
import { Button, Icon, Theme } from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { NAV, ORG } from './content';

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
        ? `${title} - ${ORG.name}`
        : `${ORG.name} - neighbors planting a greener valley`;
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
 * A link to a section of a page, `/about#message`, scrolls to it. Back
 * and Forward return to where the visitor was, which ScrollRestoration does.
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

/** Every page, between the navbar and the footer. */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useScrollToSection();
  const give = (small?: boolean) => (
    <Button
      as={Link}
      to="/donate"
      color="primary"
      size={small ? 'small' : undefined}
    >
      <Icon name="heart" />
      <span>Donate</span>
    </Button>
  );
  return (
    <Theme isRoot colorMode={mode}>
      <SiteNavbar
        contained
        className="grove-nav"
        brand={<Brand compact />}
        links={NAV}
        touchActions={give(true)}
        actions={
          <>
            <SchemeToggle />
            {give()}
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="Neighbors planting street trees and bringing Linnet Creek back to life, one block and one bend at a time."
        columns={[
          {
            title: 'Give',
            items: [
              { label: 'Donate', to: '/donate' },
              { label: 'Give monthly', to: '/donate?often=month' },
              { label: 'Where it goes', to: '/impact' },
            ],
          },
          {
            title: 'Get involved',
            items: [
              { label: 'Our work', to: '/work' },
              { label: 'Volunteer days', to: '/volunteer' },
              { label: 'Ask for a tree', to: '/about?about=tree#message' },
              { label: 'Tree Keepers', to: '/work#keepers' },
              { label: 'Team and board', to: '/about#people' },
            ],
          },
          {
            title: 'Get in touch',
            items: [
              { label: ORG.address, icon: 'location-dot' },
              { label: ORG.phone, icon: 'phone', href: ORG.phoneHref },
              {
                label: ORG.email,
                icon: 'envelope',
                href: `mailto:${ORG.email}`,
              },
            ],
          },
        ]}
        copyright={`© 2026 ${ORG.name}, EIN ${ORG.ein}. An invented nonprofit, made for a bestax template.`}
      />
      <ScrollRestoration getKey={placeOf} />
    </Theme>
  );
}
