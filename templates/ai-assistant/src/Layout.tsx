import { useEffect } from 'react';
import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
} from 'react-router';
import { Button, Icon, Span, Theme } from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { SiteNavbar } from './blocks/site-navbar';
import { SiteFooter } from './blocks/site-footer';
import { Brand } from './composites/Brand';
import { NAV, PRODUCT, SIGN_UP } from './content';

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
        ? `${title} - ${PRODUCT.name}`
        : `${PRODUCT.name} - answers from your team's own docs`;
  }, [title]);
}

/**
 * A link to a section of a page, `/#faq`, scrolls to it once the page is
 * there, each time it's followed, the same address again included.
 */
function useScrollToSection() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);
}

/** Every page: the navbar, the page, then the footer. */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useScrollToSection();
  return (
    <Theme isRoot colorMode={mode}>
      <SiteNavbar
        brand={<Brand />}
        links={NAV}
        touchActions={<SchemeToggle />}
        actions={
          <>
            {/* Beside the burger on a phone and tablet, so only here from the desktop up. */}
            <Span visibilityTouch="hidden">
              <SchemeToggle />
            </Span>
            <Button as={Link} to={SIGN_UP} color="primary">
              <Icon name="rocket" />
              <span>Get started</span>
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={PRODUCT.tagline}
        columns={[
          {
            title: 'Product',
            items: NAV.map(link => ({
              label: link.label === 'Demo' ? 'Live demo' : link.label,
              to: link.to,
            })),
          },
          {
            title: 'Get in touch',
            items: [
              {
                label: PRODUCT.email,
                icon: 'envelope',
                href: `mailto:${PRODUCT.email}`,
              },
              {
                label: PRODUCT.sales,
                icon: 'briefcase',
                href: `mailto:${PRODUCT.sales}`,
              },
              { label: PRODUCT.phone, icon: 'phone', href: PRODUCT.phoneHref },
            ],
          },
        ]}
        copyright={`© 2026 ${PRODUCT.company}. An invented company, made for a bestax template.`}
      />
      <ScrollRestoration />
    </Theme>
  );
}
