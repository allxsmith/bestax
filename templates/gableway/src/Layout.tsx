import { useEffect } from 'react';
import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
  useNavigate,
} from 'react-router';
import { Button, Flex, Icon, Theme } from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { SavedCount, useSaved } from './blocks/saved-items';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { DemoBar } from './composites/DemoBar';
import { SITE } from './data/homes';
import { savedHomes } from './stores';

const LINKS = [
  { label: 'Buy', to: '/homes?for=buy' },
  { label: 'Rent', to: '/homes?for=rent' },
  { label: 'Sell', to: '/sell' },
  { label: 'Agents', to: '/agents' },
  { label: 'Neighborhoods', to: '/#neighborhoods' },
];

/** The browser tab takes the deepest page's title. */
function usePageTitle() {
  const title = useMatches()
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title = title ? `${title} - ${SITE.name}` : SITE.name;
  }, [title]);
}

/** A link to a section of a page, `/#neighborhoods`, scrolls to it once the page is there. */
function useScrollToSection() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [pathname, hash]);
}

/** Every page: the demo notice, the navbar, the page and the footer. */
export function Layout() {
  const { mode } = useColorMode();
  const saved = useSaved(savedHomes);
  const navigate = useNavigate();
  usePageTitle();
  useScrollToSection();
  const count = (
    <Flex alignItems="center" gap="0.5">
      <SavedCount
        count={saved.count}
        label="Saved homes"
        href="/saved"
        onNavigate={href => void navigate(href)}
      />
      <SchemeToggle />
    </Flex>
  );
  return (
    <Theme isRoot colorMode={mode}>
      <DemoBar />
      <SiteNavbar
        contained
        brand={<Brand />}
        links={LINKS}
        touchActions={count}
        actions={
          <>
            <Button
              as="a"
              href={SITE.phoneHref}
              color="ghost"
              textColor="inherit"
            >
              <Icon name="phone" />
              <span>{SITE.phone}</span>
            </Button>
            <Flex visibilityTouch="hidden">{count}</Flex>
            <Button as={Link} to="/sell" color="primary">
              <Icon name="house-circle-check" />
              <span>Free valuation</span>
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={SITE.blurb}
        columns={[
          {
            title: 'Homes',
            items: [
              { label: 'Buy', to: '/homes?for=buy' },
              { label: 'Rent', to: '/homes?for=rent' },
              { label: 'Neighborhoods', to: '/#neighborhoods' },
              { label: 'Saved homes', to: '/saved' },
            ],
          },
          {
            title: SITE.name,
            items: [
              { label: 'Our agents', to: '/agents' },
              { label: 'Free valuation', to: '/sell' },
            ],
          },
          {
            title: 'Get in touch',
            items: [
              {
                label: SITE.email,
                href: `mailto:${SITE.email}`,
                icon: 'envelope',
              },
              { label: SITE.phone, href: SITE.phoneHref, icon: 'phone' },
              { label: SITE.address, icon: 'location-dot' },
            ],
          },
        ]}
        copyright={`© 2026 ${SITE.name} Realty. An invented brokerage, with invented homes and people.`}
      />
      <ScrollRestoration />
    </Theme>
  );
}
