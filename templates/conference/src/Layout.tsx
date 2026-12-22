import { useEffect } from 'react';
import {
  Link as RouterLink,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
} from 'react-router';
import { Button, Icon, Theme } from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { EVENT, NAV } from './content';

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
        ? `${title} - ${EVENT.name} ${EVENT.year}`
        : `${EVENT.name} ${EVENT.year} - ${EVENT.line.toLowerCase()}`;
  }, [title]);
}

/** A link to a section of a page, `/conduct#getting-help`, scrolls to it. */
function useScrollToSection() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);
}

/**
 * Every page: the navbar, the page, then the footer, in the conference's
 * colors. Theme sets a harbor blue primary and link and cool grays from
 * Bulma's own variables, so every component follows them.
 */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useScrollToSection();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="203"
      primaryS="67%"
      primaryL="36%"
      linkH="203"
      linkS="67%"
      linkL="36%"
      schemeH="215"
      schemeS="18%"
      // The lightness of blue text, which the trios don't move. On dark it's
      // light enough to read on the blue's soft shade too, under the tags
      // and the figures.
      bulmaVars={{
        '--bulma-primary-on-scheme-l': { light: '31%', dark: '66%' },
        '--bulma-link-on-scheme-l': { light: '31%', dark: '66%' },
      }}
    >
      <SiteNavbar
        className="glasspier-nav"
        contained
        brand={<Brand />}
        links={NAV}
        touchActions={<SchemeToggle />}
        actions={
          <>
            <SchemeToggle />
            <Button as={RouterLink} to="/tickets" color="primary">
              <Icon name="ticket" />
              <span>Get tickets</span>
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="A community-run conference for people who build the web, on a pier in Port Aldine every June."
        columns={[
          {
            title: 'Conference',
            items: [
              { label: 'Schedule', to: '/schedule' },
              { label: 'Speakers', to: '/speakers' },
              { label: 'Tickets', to: '/tickets' },
              { label: 'Venue and travel', to: '/venue' },
            ],
          },
          {
            title: 'Get involved',
            items: [
              { label: 'Call for proposals', to: '/speak' },
              { label: 'Code of conduct', to: '/conduct' },
              { label: 'Accessibility', to: '/venue#access' },
            ],
          },
          {
            title: 'Get in touch',
            items: [
              {
                label: EVENT.email,
                icon: 'envelope',
                href: `mailto:${EVENT.email}`,
              },
              {
                label: 'Pier 4, Quayside Road, Port Aldine',
                icon: 'location-dot',
              },
            ],
          },
        ]}
        copyright={`© ${EVENT.year} ${EVENT.name}. An invented conference, made for a bestax template.`}
      />
      <ScrollRestoration />
    </Theme>
  );
}
