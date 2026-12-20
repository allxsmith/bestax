import { useEffect } from 'react';
import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
} from 'react-router';
import { Button, Icon, IconButton, Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { SiteNavbar } from './blocks/site-navbar';
import { SiteFooter } from './blocks/site-footer';
import { Brand } from './composites/Brand';
import { TopBar } from './composites/TopBar';
import { NAV, PRACTICE } from './content';

/** The browser tab takes the deepest page's title. */
function usePageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title = title ? `${title} - ${PRACTICE.name}` : PRACTICE.name;
  }, [title]);
}

/** A link to a section of a page, `/#faq`, scrolls to it once the page is there. */
function useScrollToSection() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [pathname, hash]);
}

/** Every page: the top bar, the navbar, the page, and the footer. */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useScrollToSection();
  return (
    <Theme isRoot colorMode={mode}>
      <TopBar />
      <SiteNavbar
        brand={<Brand compact />}
        links={NAV}
        touchActions={
          <IconButton
            as="a"
            href={PRACTICE.phoneHref}
            icon={<Icon name="phone" />}
            aria-label={`Call ${PRACTICE.phone}`}
          />
        }
        actions={
          <>
            <Button
              as="a"
              href={PRACTICE.phoneHref}
              color="ghost"
              visibilityTouch="hidden"
            >
              <Icon name="phone" />
              <span>{PRACTICE.phone}</span>
            </Button>
            <Button as={Link} to="/book" color="primary">
              <Icon name="calendar-check" />
              <span>Book a visit</span>
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="Gentle, unhurried dental care for every age, on Linden Street since 2001."
        columns={[
          {
            title: 'Visit',
            items: [
              ...NAV.map(link => ({ label: link.label, to: link.to })),
              { label: 'Book a visit', to: '/book' },
            ],
          },
          {
            title: 'Get in touch',
            items: [
              { label: PRACTICE.address, icon: 'location-dot' },
              {
                label: PRACTICE.phone,
                icon: 'phone',
                href: PRACTICE.phoneHref,
              },
              {
                label: PRACTICE.email,
                icon: 'envelope',
                href: `mailto:${PRACTICE.email}`,
              },
            ],
          },
        ]}
        copyright={`© 2026 ${PRACTICE.name}. An invented practice, made for a bestax template.`}
      />
      <ScrollRestoration />
    </Theme>
  );
}
