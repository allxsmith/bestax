import { Outlet } from 'react-router';
import { ConfigProvider, Theme } from '@allxsmith/bestax-bulma';
import { prismHighlighter } from './blocks/code-highlight';
import { useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteFooter } from './blocks/site-footer';
import { Brand } from './composites/Brand';
import { NAV, PROJECTS, SITE } from './content';

/** Every page: its own night band and words, then the footer. */
export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <ConfigProvider codeHighlighter={prismHighlighter}>
        <main>
          <Outlet />
        </main>
        <SiteFooter
          brand={<Brand />}
          about={SITE.about}
          columns={[
            {
              title: 'Pages',
              items: NAV.map(({ label, to }) => ({ label, to })),
            },
            {
              title: 'Projects',
              items: PROJECTS.slice(0, 4).map(({ slug }) => ({
                label: slug,
                to: `/projects/${slug}`,
              })),
            },
            {
              title: 'Say hello',
              items: [
                {
                  label: SITE.email,
                  href: `mailto:${SITE.email}`,
                  icon: 'envelope',
                },
                {
                  label: SITE.open,
                  to: '/contact?topic=work',
                  icon: 'calendar',
                },
              ],
            },
          ]}
          copyright="© 2026 Tamsin Okoro, an invented person. Every project, company and number on this site is made up."
        />
        <ScrollMemory />
      </ConfigProvider>
    </Theme>
  );
}
