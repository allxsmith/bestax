import { Outlet, useLocation } from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteFooter } from './blocks/site-footer';
import { Letters } from './composites/Letters';
import { Navbar, Wordmark } from './composites/Navbar';
import { NAV, SERIES, SITE } from './content';

/**
 * Every page: the navbar, which the home page draws over its photograph
 * instead, then the letters and the footer.
 */
export function Layout() {
  const { mode } = useColorMode();
  const { pathname } = useLocation();
  return (
    <Theme isRoot colorMode={mode}>
      {pathname !== '/' && <Navbar />}
      <main>
        <Outlet />
      </main>
      <Letters />
      <SiteFooter
        brand={<Wordmark />}
        about={SITE.about}
        columns={[
          {
            title: 'Pages',
            items: NAV.map(({ label, to }) => ({ label, to })),
          },
          {
            title: 'Series',
            items: SERIES.map(({ slug, name }) => ({
              label: name,
              to: `/work/${slug}`,
            })),
          },
          {
            title: 'The studio',
            items: [
              {
                label: SITE.email,
                href: `mailto:${SITE.email}`,
                icon: 'envelope',
              },
              { label: 'Skerry Point, by appointment', icon: 'location-dot' },
            ],
          },
        ]}
        copyright="© 2026 Ines Halloran, an invented photographer. Every picture here is an illustration made for this template."
      />
      <ScrollMemory />
    </Theme>
  );
}
