import { useEffect } from 'react';
import { Link, Outlet, useMatches } from 'react-router';
import { Button, Icon, Span, Theme } from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { NAV, PTA } from './content';

/** The browser tab takes the page's title. */
function usePageTitle() {
  const handle = useMatches().at(-1)?.handle as { title?: string } | undefined;
  const title = handle?.title;
  useEffect(() => {
    document.title =
      title && title !== 'Home'
        ? `${title} - ${PTA.name}`
        : `${PTA.name} - parents and teachers of Thimbleberry Elementary`;
  }, [title]);
}

/** Every page: the navbar, the page, then the footer. */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="348"
      primaryS="70%"
      primaryL="45%"
      linkH="348"
      linkS="70%"
      linkL="45%"
    >
      <SiteNavbar
        contained
        brand={<Brand compact />}
        links={NAV}
        touchActions={
          <Button as={Link} to="/join" color="primary" size="small">
            Join
          </Button>
        }
        actions={
          <>
            <SchemeToggle />
            <Button as={Link} to="/fundraisers#give">
              <Icon name="heart" />
              <span>Donate</span>
            </Button>
            <Button as={Link} to="/join" color="primary">
              <Icon name="user-plus" />
              <span>Join the PTA</span>
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={PTA.about}
        columns={[
          {
            title: 'Get involved',
            items: [
              { label: 'Events', to: '/events' },
              { label: 'Volunteer', to: '/volunteer' },
              { label: 'Join the PTA', to: '/join' },
              { label: 'Donate', to: '/fundraisers#give' },
            ],
          },
          {
            title: 'About',
            items: [
              { label: 'Meetings and minutes', to: '/meetings' },
              { label: 'The board', to: '/about#board' },
              { label: 'Budget and bylaws', to: '/meetings#reports' },
            ],
          },
          {
            title: 'Write to us',
            items: [
              {
                label: 'Email the PTA',
                icon: 'envelope',
                href: `mailto:${PTA.email}`,
              },
            ],
          },
        ]}
        copyright={
          <Span>
            © 2026 {PTA.name}. An invented PTA for an invented school, made for
            a bestax template.
          </Span>
        }
      />
      <ScrollMemory />
    </Theme>
  );
}
