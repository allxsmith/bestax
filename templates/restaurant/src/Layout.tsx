import { useEffect } from 'react';
import {
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
} from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { Brand } from './composites/Brand';
import { NAV, PLACE } from './content';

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
        ? `${title} - ${PLACE.name}`
        : `${PLACE.name} - ${PLACE.line.toLowerCase()}`;
  }, [title]);
}

/**
 * A link to a section of a page, `/visit#questions`, scrolls to it once the
 * page is there, each time it's followed.
 */
function useScrollToSection() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);
}

/**
 * Every page: its own dark band and sections, then the footer, in the
 * restaurant's colors. Theme sets an ember primary and link and warm greys
 * from Bulma's own variables, so every component follows them.
 */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useScrollToSection();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="16"
      primaryS="68%"
      primaryL="42%"
      linkH="16"
      linkS="68%"
      linkL="42%"
      schemeH="28"
      schemeS="14%"
    >
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="Seasonal plates from an open hearth, on the harbor in Port Ellery since 2015."
        columns={[
          {
            title: 'Visit',
            items: [
              ...NAV.map(link => ({ label: link.label, to: link.to })),
              { label: 'Book a table', to: '/reserve' },
            ],
          },
          {
            title: 'Hours',
            items: [
              { label: 'Dinner from 5 PM, Tuesday to Sunday' },
              { label: 'Brunch at the weekend from 10 AM' },
              { label: 'Closed Mondays' },
            ],
          },
          {
            title: 'Get in touch',
            items: [
              { label: PLACE.address, icon: 'location-dot' },
              { label: PLACE.phone, icon: 'phone', href: PLACE.phoneHref },
              {
                label: PLACE.email,
                icon: 'envelope',
                href: `mailto:${PLACE.email}`,
              },
            ],
          },
        ]}
        copyright={`© 2026 ${PLACE.name}. An invented restaurant, made for a bestax template.`}
      />
      <ScrollRestoration />
    </Theme>
  );
}
