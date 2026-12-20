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
import { NAV, PRODUCT } from './content';
import { TrialProvider } from './composites/Trial';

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
        : `${PRODUCT.name} - cookie-free website analytics`;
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

/** Every page: its own night band and sections, then the footer. Each page draws its band, since its words differ. */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useScrollToSection();
  return (
    <Theme isRoot colorMode={mode}>
      <TrialProvider>
        <main id="main">
          <Outlet />
        </main>
        <SiteFooter
          brand={<Brand />}
          about={PRODUCT.tagline}
          columns={[
            {
              title: 'Product',
              items: NAV.map(link => ({ label: link.label, to: link.to })),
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
                {
                  label: PRODUCT.phone,
                  icon: 'phone',
                  href: PRODUCT.phoneHref,
                },
              ],
            },
          ]}
          copyright={`© 2026 ${PRODUCT.company}. An invented company, made for a bestax template.`}
        />
        <ScrollRestoration />
      </TrialProvider>
    </Theme>
  );
}
