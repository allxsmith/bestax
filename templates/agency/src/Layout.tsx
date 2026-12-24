import { useEffect } from 'react';
import { Link, Outlet, useMatches } from 'react-router';
import { Button, Icon, Span, Theme } from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { NAV, PROJECTS, STUDIO } from './content';

/** The browser tab takes the project's name on its page, and elsewhere the deepest page's title. */
function usePageTitle() {
  const matches = useMatches();
  const { pathname, params } = matches[matches.length - 1];
  const project = PROJECTS.find(item => item.slug === params.slug);
  const handle = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  // An address with a project's name that no project has is the 404 page.
  const title = pathname.startsWith('/work/')
    ? (project?.client ?? 'Page not found')
    : handle;
  useEffect(() => {
    document.title = title ? `${title} - ${STUDIO.name}` : STUDIO.name;
  }, [title]);
}

/**
 * Every page: the navbar, the page and the footer, in the studio's colors.
 * Theme moves primary to Bulma's own indigo, the link color, so the buttons,
 * the bands and the links are one color. index.css sets the shade of it
 * that text takes.
 */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="233"
      primaryS="100%"
      primaryL="63%"
    >
      <SiteNavbar
        brand={<Brand />}
        links={NAV}
        contained
        touchActions={<SchemeToggle />}
        actions={
          <>
            {/* Beside the burger on a phone and tablet, so only here from the desktop up. */}
            <Span visibilityTouch="hidden">
              <SchemeToggle />
            </Span>
            <Button as={Link} to="/contact" color="primary" isRounded>
              <span>Start a project</span>
              <Icon name="arrow-right" />
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={`An independent brand and product design studio in ${STUDIO.city}.`}
        columns={[
          {
            title: 'Studio',
            items: [
              { label: 'Work', to: '/work' },
              { label: 'Services', to: '/services' },
              { label: 'About the studio', to: '/studio' },
              { label: 'Start a project', to: '/contact' },
            ],
          },
          {
            title: 'Contact',
            items: [
              {
                label: STUDIO.email,
                icon: 'envelope',
                href: `mailto:${STUDIO.email}`,
              },
              { label: STUDIO.phone, icon: 'phone', href: STUDIO.phoneHref },
              {
                label: `${STUDIO.street}, ${STUDIO.city}`,
                icon: 'location-dot',
              },
            ],
          },
        ]}
        copyright={`© 2026 ${STUDIO.name}. An invented studio, made for a bestax template.`}
      />
      <ScrollMemory />
    </Theme>
  );
}
